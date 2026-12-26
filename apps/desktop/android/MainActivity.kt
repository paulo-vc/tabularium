package io.github.paulovc.tabularpg

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintManager
import android.util.Base64
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.io.File
import kotlin.concurrent.thread

/**
 * A tela do app. O Tauri gera este arquivo a cada build; o workflow o troca por este, que faz o
 * que o WebView do Android não faz sozinho: salvar um arquivo, imprimir e deixar a página livre
 * das barras do sistema e do teclado.
 */
class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    paintBars()
    super.onCreate(savedInstanceState)
    // Com o teclado aberto, a página encolhe: o campo do chat fica acima dele.
    ViewCompat.setOnApplyWindowInsetsListener(findViewById<View>(android.R.id.content)) { view, insets ->
      val room = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or
          WindowInsetsCompat.Type.displayCutout() or
          WindowInsetsCompat.Type.ime(),
      )
      view.setPadding(room.left, room.top, room.right, room.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    paintBars()
  }

  /** Atrás das barras do sistema, a cor do app; os ícones delas seguem o tema do aparelho. */
  private fun paintBars() {
    enableEdgeToEdge()
    val night = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
    val dark = night == Configuration.UI_MODE_NIGHT_YES
    window.decorView.setBackgroundColor(Color.parseColor(if (dark) "#121110" else "#f5f3ef"))
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(PageBridge(this, webView), "TabulariumAndroid")
  }
}

/** `window.TabulariumAndroid`, na página. O outro lado é `apps/web/src/lib/android.ts`. */
private class PageBridge(private val activity: MainActivity, private val webView: WebView) {
  // Os métodos chamados pela página rodam todos na mesma linha, fora da principal.
  private val draft = File(activity.cacheDir, "salvar.tmp")
  private var name = "tabularium"
  private var type = "application/octet-stream"

  @JavascriptInterface
  fun saveStart(name: String, type: String) {
    this.name = name
    this.type = type.substringBefore(';')
    draft.delete()
  }

  @JavascriptInterface
  fun savePart(base64: String) {
    draft.appendBytes(Base64.decode(base64, Base64.DEFAULT))
  }

  @JavascriptInterface
  fun saveEnd() {
    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE)
      .setType(type)
      .putExtra(Intent.EXTRA_TITLE, name)
    activity.runOnUiThread {
      try {
        activity.launchActivityForResult(intent) { result ->
          val place = result?.data?.data
          if (result?.resultCode == Activity.RESULT_OK && place != null) copyTo(place) else finish(false)
        }
      } catch (error: Exception) {
        Logger.error("Nao deu para escolher onde salvar: ${error.message}")
        finish(false)
      }
    }
  }

  private fun copyTo(place: Uri) = thread {
    val saved = try {
      val output = activity.contentResolver.openOutputStream(place, "wt")
      output?.use { target -> draft.inputStream().use { it.copyTo(target) } }
      output != null
    } catch (error: Exception) {
      Logger.error("Nao deu para salvar o arquivo: ${error.message}")
      false
    }
    finish(saved)
  }

  private fun finish(saved: Boolean) {
    draft.delete()
    webView.post { webView.evaluateJavascript("window.tabulariumSaved?.($saved)", null) }
  }

  @JavascriptInterface
  fun print(title: String) {
    activity.runOnUiThread {
      val printer = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
      printer?.print(
        title,
        webView.createPrintDocumentAdapter(title),
        PrintAttributes.Builder().build(),
      )
    }
  }
}
