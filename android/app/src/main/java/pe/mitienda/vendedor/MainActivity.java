package pe.mitienda.vendedor;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.service.notification.NotificationListenerService;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;

import java.io.ByteArrayInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.Charset;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Mi Tienda: una sola pantalla con la web de la app. La carpeta web/ va dentro del APK
 * y se sirve desde https://appassets.androidplatform.net/, sin internet.
 */
public final class MainActivity extends Activity {

    private static final String TAG = "MiTienda";
    private static final String ORIGEN = "appassets.androidplatform.net";
    private static final String INICIO = "https://" + ORIGEN + "/index.html";
    private static final int PEDIR_ARCHIVO = 2;
    private static final int PEDIR_CAMARA = 3;
    private static final int PEDIR_VOZ = 4;
    // Mismos colores que web/css/app.css
    private static final int PARED = 0xFFDCEFEA;
    private static final int MAIZ = 0xFFFFC928;
    private static final Charset UTF8 = Charset.forName("UTF-8");

    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Runnable revisar = new Runnable() {
        @Override
        public void run() {
            revisarYapes();
        }
    };

    private FrameLayout raiz;
    private WebView web;
    private PuenteNativo puente;
    private float densidad;
    private int insetAbajoCss;
    private ValueCallback<Uri[]> eleccion;
    private PermissionRequest pedidoCamara;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        densidad = getResources().getDisplayMetrics().density;
        raiz = new FrameLayout(this);
        raiz.setBackgroundColor(MAIZ); // lo que se ve detrás de la hora: sigue el toldo
        setContentView(raiz);
        puente = new PuenteNativo(this);
        crearWeb();
        if (Build.VERSION.SDK_INT >= 30) {
            Api30.bordeABorde(this, raiz);
        } else {
            barrasClasicas();
        }
        if (Build.VERSION.SDK_INT >= 33) {
            Api33.registrarAtras(this);
        }
        web.loadUrl(INICIO);
    }

    @Override
    protected void onStart() {
        super.onStart();
        YapeAlmacen.alGuardar(revisar);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        revisarYapes();
        reconectarVerificador();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onStop() {
        YapeAlmacen.alGuardar(null);
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        raiz.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void crearWeb() {
        web = new WebView(this);
        web.setBackgroundColor(PARED);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings ajustes = web.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setDomStorageEnabled(true);
        ajustes.setAllowFileAccess(false);
        // Acceso a content:// queda como viene: «Traer una copia» lee el archivo que elige el vendedor.
        // La web solo carga archivos de dentro del APK, así que no hay páginas de afuera que lo usen.
        ajustes.setAllowContentAccess(true);
        ajustes.setGeolocationEnabled(false);
        ajustes.setSupportZoom(false);
        ajustes.setBuiltInZoomControls(false);
        ajustes.setDisplayZoomControls(false);
        ajustes.setTextZoom(100);
        ajustes.setSupportMultipleWindows(false);
        ajustes.setJavaScriptCanOpenWindowsAutomatically(false);
        ajustes.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(puente, "TiendaNativa");
        web.setWebViewClient(new Cliente());
        web.setWebChromeClient(new Navegador());
        raiz.addView(web, 0, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    // ----- Botón Atrás: primero la web (cierra la ventana de abajo o vuelve a Vender); si no, sale. -----

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        atras();
    }

    void atras() {
        web.evaluateJavascript("window.TiendaAtras ? window.TiendaAtras() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String valor) {
                if (!"true".equals(valor)) {
                    moveTaskToBack(true);
                }
            }
        });
    }

    // ----- Lo que pide la web por el puente -----

    void revisarYapes() {
        web.evaluateJavascript("window.TiendaYape && window.TiendaYape.revisar()", null);
    }

    /** La pantalla de Android donde se da permiso a Mi Tienda para leer los avisos. */
    void abrirPermiso() {
        ComponentName servicio = new ComponentName(this, YapeListenerService.class);
        if (Build.VERSION.SDK_INT >= 30) {
            Intent detalle = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                    .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, servicio.flattenToString());
            if (abrir(detalle)) {
                return;
            }
        }
        if (abrir(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))) {
            return;
        }
        abrir(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
    }

    void pantallaEncendida(boolean encendida) {
        if (encendida) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } else {
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }
    }

    /** «Mandarme una copia»: Android pregunta por dónde (WhatsApp, Drive...). */
    void enviarCopia(final String contenido) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                try (OutputStream salida = new FileOutputStream(CopiaProvider.archivo(MainActivity.this))) {
                    salida.write(contenido.getBytes(UTF8));
                } catch (IOException e) {
                    Log.w(TAG, "No se pudo preparar la copia", e);
                    return;
                }
                principal.post(new Runnable() {
                    @Override
                    public void run() {
                        Intent enviar = new Intent(Intent.ACTION_SEND)
                                .setType("application/json")
                                .putExtra(Intent.EXTRA_STREAM, CopiaProvider.URI)
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        enviar.setClipData(ClipData.newRawUri("Copia de Mi Tienda", CopiaProvider.URI));
                        abrir(Intent.createChooser(enviar, null));
                    }
                });
            }
        }, "enviar-copia").start();
    }

    /** ¿Este celular trae el dictado de Google (u otro)? */
    boolean puedeOir() {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).resolveActivity(getPackageManager()) != null;
    }

    /**
     * «Hablar»: Android muestra su propia ventanita y devuelve lo que oyó. El micrófono lo usa esa ventanita,
     * no esta app, así que no se pide ningún permiso. nombres: los productos, para que los reconozca mejor.
     */
    void escuchar(ArrayList<String> nombres) {
        Intent oir = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-PE")
                .putExtra(RecognizerIntent.EXTRA_PROMPT, "¿Qué lleva? Por ejemplo: dos panes y una leche")
                .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        if (Build.VERSION.SDK_INT >= 33) {
            oir.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, nombres);
        }
        try {
            startActivityForResult(oir, PEDIR_VOZ);
        } catch (ActivityNotFoundException | SecurityException e) {
            responderVoz("null");
        }
    }

    /** versiones: lista JSON de lo que se oyó, [] si se arrepintió, null si no se pudo. */
    private void responderVoz(String versiones) {
        web.evaluateJavascript("window.TiendaVoz && window.TiendaVoz.oido(" + versiones + ")", null);
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent datos) {
        super.onActivityResult(pedido, resultado, datos);
        if (pedido == PEDIR_VOZ) {
            ArrayList<String> oido = resultado == RESULT_OK && datos != null
                    ? datos.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
            boolean fallo = resultado != RESULT_OK && resultado != RESULT_CANCELED;
            responderVoz(fallo ? "null" : new JSONArray(oido == null ? new ArrayList<String>() : oido).toString());
            return;
        }
        Uri elegido = resultado == RESULT_OK && datos != null ? datos.getData() : null;
        if (pedido == PEDIR_ARCHIVO) {
            ValueCallback<Uri[]> respuesta = eleccion;
            eleccion = null;
            if (respuesta != null) {
                respuesta.onReceiveValue(elegido == null ? null : new Uri[] {elegido});
            }
        }
    }

    // ----- Cámara (fotos de los productos) -----

    @Override
    public void onRequestPermissionsResult(int pedido, String[] permisos, int[] respuestas) {
        super.onRequestPermissionsResult(pedido, permisos, respuestas);
        if (pedido == PEDIR_CAMARA) {
            responderCamara(respuestas.length > 0 && respuestas[0] == PackageManager.PERMISSION_GRANTED);
        }
    }

    private void responderCamara(boolean permitida) {
        PermissionRequest pedido = pedidoCamara;
        pedidoCamara = null;
        if (pedido == null) {
            return;
        }
        if (permitida) {
            pedido.grant(new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
        } else {
            pedido.deny();
        }
    }

    // ----- Verificador de Yape -----

    /** Si el permiso está dado pero Android no conectó el lector (pasa en algunos celulares), se lo pide otra vez. */
    private void reconectarVerificador() {
        if (YapeListenerService.conectado() || !YapeListenerService.permisoActivo(this)) {
            return;
        }
        try {
            NotificationListenerService.requestRebind(new ComponentName(this, YapeListenerService.class));
        } catch (RuntimeException e) {
            Log.w(TAG, "No se pudo reconectar el verificador", e);
        }
    }

    // ----- Enlaces que salen de la app (WhatsApp, llamadas) -----

    private void abrirAfuera(Uri url) {
        String esquema = url.getScheme() == null ? "" : url.getScheme().toLowerCase(Locale.ROOT);
        switch (esquema) {
            case "https":
            case "http":
            case "tel":
            case "mailto":
            case "sms":
            case "whatsapp":
                abrir(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
                break;
            default:
                Log.w(TAG, "Enlace ignorado: " + esquema);
        }
    }

    private boolean abrir(Intent intent) {
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }

    private static boolean esDeLaApp(Uri url) {
        return "https".equals(url.getScheme()) && ORIGEN.equals(url.getHost());
    }

    // ----- Barras del sistema -----

    /** Alto de la barra de navegación (en px de la web) para que las pestañas no queden debajo. */
    void insetAbajo(int pixeles) {
        int css = Math.round(pixeles / densidad);
        if (css != insetAbajoCss) {
            insetAbajoCss = css;
            ponerInsetAbajo();
        }
    }

    private void ponerInsetAbajo() {
        web.evaluateJavascript(
                "document.documentElement.style.setProperty('--inset-abajo','" + insetAbajoCss + "px')", null);
    }

    /** Android 7 a 10: barra de arriba amarilla (como el toldo) y la de abajo blanca (como las pestañas). */
    @SuppressWarnings("deprecation")
    private void barrasClasicas() {
        Window ventana = getWindow();
        ventana.setStatusBarColor(MAIZ);
        View decor = ventana.getDecorView();
        int marcas = decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) {
            ventana.setNavigationBarColor(Color.WHITE);
            marcas |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        } else {
            ventana.setNavigationBarColor(Color.BLACK);
        }
        decor.setSystemUiVisibility(marcas);
    }

    /** Android 11 en adelante: la app llega de borde a borde y ella misma deja sitio a las barras y al teclado. */
    @TargetApi(30)
    private static final class Api30 {
        @SuppressWarnings("deprecation")
        static void bordeABorde(final MainActivity actividad, View raiz) {
            Window ventana = actividad.getWindow();
            ventana.setDecorFitsSystemWindows(false);
            ventana.setStatusBarColor(Color.TRANSPARENT);
            ventana.setNavigationBarColor(Color.TRANSPARENT);
            ventana.setNavigationBarContrastEnforced(false);
            WindowInsetsController barras = ventana.getInsetsController();
            if (barras != null) {
                // Íconos oscuros arriba (toldo amarillo) y abajo (pestañas blancas).
                int claras = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                barras.setSystemBarsAppearance(claras, claras);
            }
            raiz.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View vista, WindowInsets insets) {
                    Insets sistema = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    Insets teclado = insets.getInsets(WindowInsets.Type.ime());
                    // Arriba y a los lados, margen del color del toldo. Abajo, el teclado sube la web;
                    // sin teclado, la web llega al borde y sus pestañas dejan sitio con --inset-abajo.
                    vista.setPadding(sistema.left, sistema.top, sistema.right, teclado.bottom);
                    actividad.insetAbajo(teclado.bottom > 0 ? 0 : sistema.bottom);
                    return WindowInsets.CONSUMED;
                }
            });
        }
    }

    /** Android 13 en adelante: el gesto o botón Atrás llega por aquí. */
    @TargetApi(33)
    private static final class Api33 {
        static void registrarAtras(final MainActivity actividad) {
            actividad.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() {
                        @Override
                        public void onBackInvoked() {
                            actividad.atras();
                        }
                    });
        }
    }

    // ----- La web: archivos de la app, enlaces y permisos -----

    private final class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView vista, WebResourceRequest pedido) {
            Uri url = pedido.getUrl();
            return esDeLaApp(url) ? responder(getAssets(), url.getPath()) : null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView vista, WebResourceRequest pedido) {
            Uri url = pedido.getUrl();
            if (esDeLaApp(url)) {
                return false;
            }
            abrirAfuera(url);
            return true;
        }

        @Override
        public void onPageCommitVisible(WebView vista, String url) {
            ponerInsetAbajo();
        }

        @Override
        public void onPageFinished(WebView vista, String url) {
            ponerInsetAbajo();
        }

        @Override
        @TargetApi(26)
        public boolean onRenderProcessGone(WebView vista, RenderProcessGoneDetail detalle) {
            // Android cerró la parte web (por memoria o por un fallo): se arma otra en vez de cerrar la app.
            Log.w(TAG, "La web se cerró; se vuelve a abrir");
            if (vista == web) {
                raiz.removeView(web);
                web.destroy();
                crearWeb();
                web.loadUrl(INICIO);
            }
            return true;
        }
    }

    private final class Navegador extends WebChromeClient {
        /** El vendedor elige una foto de la galería o el archivo de una copia; la web lo lee. */
        @Override
        public boolean onShowFileChooser(WebView vista, ValueCallback<Uri[]> respuesta, FileChooserParams parametros) {
            if (eleccion != null) {
                eleccion.onReceiveValue(null);
            }
            eleccion = respuesta;
            boolean foto = Arrays.asList(parametros.getAcceptTypes()).contains("image/*");
            Intent abrirArchivo = foto && Build.VERSION.SDK_INT >= 33
                    ? new Intent(MediaStore.ACTION_PICK_IMAGES)
                    : new Intent(Intent.ACTION_OPEN_DOCUMENT)
                            .addCategory(Intent.CATEGORY_OPENABLE)
                            .setType(foto ? "image/*" : "*/*");
            try {
                startActivityForResult(abrirArchivo, PEDIR_ARCHIVO);
                return true;
            } catch (ActivityNotFoundException e) {
                eleccion = null;
                return false;
            }
        }

        /** Solo la cámara, y solo para la propia app. Nada de micrófono. */
        @Override
        public void onPermissionRequest(PermissionRequest pedido) {
            String[] recursos = pedido.getResources();
            boolean soloCamara = recursos.length == 1 && PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(recursos[0]);
            if (!soloCamara || !esDeLaApp(pedido.getOrigin())) {
                pedido.deny();
                return;
            }
            responderCamara(false); // si quedaba uno anterior sin responder
            pedidoCamara = pedido;
            if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                responderCamara(true);
            } else {
                requestPermissions(new String[] {Manifest.permission.CAMERA}, PEDIR_CAMARA);
            }
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest pedido) {
            if (pedido.equals(pedidoCamara)) {
                pedidoCamara = null;
            }
        }
    }

    /** Sirve un archivo de web/ (empaquetado como asset) con su tipo correcto. */
    private static WebResourceResponse responder(AssetManager activos, String ruta) {
        Map<String, String> cabeceras = new HashMap<>();
        String archivo = ruta == null || ruta.isEmpty() || "/".equals(ruta) ? "index.html" : ruta.substring(1);
        // Las fotos no cambian mientras la app está abierta: guardadas, no parpadean al redibujar.
        cabeceras.put("Cache-Control", archivo.startsWith("fotos/") ? "max-age=86400" : "no-store");
        if (archivo.contains("..") || archivo.startsWith("/") || archivo.endsWith("/")) {
            return noEsta(cabeceras);
        }
        try {
            InputStream datos = activos.open(archivo);
            String tipo = tipoDe(archivo);
            return new WebResourceResponse(tipo, tipo.startsWith("image/") ? null : "utf-8", 200, "OK", cabeceras, datos);
        } catch (IOException e) {
            return noEsta(cabeceras);
        }
    }

    private static WebResourceResponse noEsta(Map<String, String> cabeceras) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", cabeceras,
                new ByteArrayInputStream(new byte[0]));
    }

    private static String tipoDe(String archivo) {
        String nombre = archivo.toLowerCase(Locale.ROOT);
        if (nombre.endsWith(".html")) {
            return "text/html";
        }
        if (nombre.endsWith(".js")) {
            return "text/javascript";
        }
        if (nombre.endsWith(".css")) {
            return "text/css";
        }
        if (nombre.endsWith(".webmanifest")) {
            return "application/manifest+json";
        }
        if (nombre.endsWith(".json")) {
            return "application/json";
        }
        if (nombre.endsWith(".ttf")) {
            return "font/ttf";
        }
        if (nombre.endsWith(".png")) {
            return "image/png";
        }
        if (nombre.endsWith(".webp")) {
            return "image/webp";
        }
        if (nombre.endsWith(".svg")) {
            return "image/svg+xml";
        }
        return "application/octet-stream";
    }
}
