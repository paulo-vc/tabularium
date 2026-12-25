/// A janela que o OBS captura. Fica fora das `capabilities`: só desenha o que a janela principal
/// manda, sem nenhuma permissão do Tauri.
#[cfg(desktop)]
const OBS_WINDOW: &str = "obs";

/// Abre a janela do OBS ou traz a que já está aberta. `async`: criar uma janela num comando
/// síncrono trava o app no Windows.
#[cfg(desktop)]
#[tauri::command]
async fn open_obs_window(app: tauri::AppHandle) -> tauri::Result<()> {
    use tauri::Manager;
    if let Some(window) = app.get_webview_window(OBS_WINDOW) {
        window.unminimize()?;
        return window.set_focus();
    }
    let page = tauri::WebviewUrl::App("obs.html".into());
    let window = tauri::WebviewWindowBuilder::new(&app, OBS_WINDOW, page)
        .title("Tabularium · OBS")
        .inner_size(1280.0, 720.0)
        .min_inner_size(640.0, 360.0);
    // O OBS escolhe como capturar pelo nome da classe da janela. Com "Chrome" no nome (o motor
    // desta aqui), ele usa a captura do Windows; sem isso, a imagem congela quando
    // a janela fica atrás de outra.
    #[cfg(windows)]
    let window = window.window_classname("Tabularium_OBS_Chrome");
    window.build()?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // Sem a janela principal não há o que mostrar: a do OBS fecha junto, e o app encerra.
    #[cfg(desktop)]
    let builder = builder
        .invoke_handler(tauri::generate_handler![open_obs_window])
        .on_window_event(|window, event| {
            use tauri::Manager;
            if window.label() == "main"
                && matches!(event, tauri::WindowEvent::Destroyed)
                && let Some(obs) = window.app_handle().get_webview_window(OBS_WINDOW)
            {
                let _ = obs.destroy();
            }
        });
    builder
        // Abre no navegador do sistema os links externos (ex.: publicar um sistema no GitHub).
        .plugin(tauri_plugin_opener::init())
        // Reinicia o app depois de instalar uma atualização.
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            // Atualização automática: baixa, confere a assinatura e instala (só no desktop).
            #[cfg(desktop)]
            app.handle()
                .plugin(tauri_plugin_updater::Builder::new().build())?;
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("erro ao iniciar o aplicativo Tauri");
}
