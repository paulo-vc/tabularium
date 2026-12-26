# A página chama estes métodos pelo nome (`window.TabulariumAndroid`): a otimização do release
# não pode renomeá-los nem tirá-los por parecerem sem uso.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
