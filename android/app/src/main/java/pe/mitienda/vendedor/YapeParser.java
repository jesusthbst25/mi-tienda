package pe.mitienda.vendedor;

import java.nio.charset.Charset;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Lee un aviso de la app Yape y decide si es plata que llegó.
 * No usa nada de Android: se prueba en la PC con YapeParserTest.
 *
 * Reglas:
 * - Se descarta si habla de una solicitud, de un Yape que salió o de una promoción,
 *   o si no trae un monto en soles.
 * - Es "ok" si además dice que te pagaron (te envió, te yapeó, recibiste...).
 *   Si no, es "dudoso": se guarda y se avisa, pero nunca se empareja solo con una venta.
 */
public final class YapeParser {

    public static final String OK = "ok";
    public static final String DUDOSO = "dudoso";

    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    /** Sin letra justo antes: así "Puente envió" no se lee como "te envió". */
    private static final String INICIO = "(?<!\\p{L})";
    private static final String FIN = "(?!\\p{L})";

    private static final Pattern DESCARTE = Pattern.compile(INICIO + "(?:solicit|yapeaste" + FIN
            + "|enviaste" + FIN + "|pagaste" + FIN + "|has\\s+enviado" + FIN + "|has\\s+pagado" + FIN
            + "|realizaste" + FIN + "|cobro|promo|gana|sorteo|descuento|oferta)", FLAGS);

    private static final Pattern TE_PAGARON = Pattern.compile(INICIO + "(?:te\\s+envi|te\\s+yape|recibiste" + FIN
            + "|te\\s+pag|te\\s+transfiri|te\\s+ha\\s+enviado|te\\s+deposit)", FLAGS);

    /** El verbo que sigue al nombre: "Rosa Pérez te envió...". */
    private static final Pattern VERBO = Pattern.compile(
            INICIO + "te\\s+(?:envi|yape|pag|transfiri|deposit|ha\\s+enviado)", FLAGS);

    private static final Pattern MONTO = Pattern.compile("S/\\.?\\s*(\\d[\\d.,]*)", FLAGS);
    /** El nombre que sigue al monto: "Recibiste S/ 8.00 de María López". */
    private static final Pattern DE_NOMBRE = Pattern.compile("\\s+de\\s+([^\\n.,;:!?¡¿()\\d]{2,60})", FLAGS);
    private static final Pattern CODIGO = Pattern.compile(INICIO
            + "c[oó]d(?:igo|\\.)?(?:\\s*de)?(?:\\s*seguridad)?(?:\\s+es)?\\s*:?\\s*(\\d{3})(?!\\d)", FLAGS);

    /** Dónde se corta lo que va antes del nombre ("Confirmación de Pago\nYape! Rosa"). */
    private static final Pattern CORTE = Pattern.compile("[\\n!¡:|•·]|\\s[-–—]\\s");
    private static final Pattern QUITAR_YAPE = Pattern.compile("^¡?yape" + FIN + "[\\s!:.,-]*", FLAGS);
    private static final Pattern BORDES = Pattern.compile("^[\\s\"'“”«»,;]+|[\\s\"'“”«»,;]+$");
    private static final Pattern COLA = Pattern.compile(
            "\\s+(?:el|a\\s+las|hoy|ayer|con|por|para|en)" + FIN + ".*$", FLAGS | Pattern.DOTALL);
    /** Un título o una frase que no es el nombre de una persona. */
    private static final Pattern GENERICO = Pattern.compile(INICIO + "(?:yape" + FIN + "|pago" + FIN + "|aviso" + FIN
            + "|confirmaci|notificaci|movimiento|transferencia|operaci|solicitud)", FLAGS);
    private static final Pattern LETRA = Pattern.compile("\\p{L}");

    private static final Charset UTF8 = Charset.forName("UTF-8");
    private static final char[] HEX = "0123456789abcdef".toCharArray();

    private YapeParser() {
    }

    /** Lo que se sacó de un aviso. El monto va en céntimos. */
    public static final class Resultado {
        public final long monto;
        public final String nombre;
        public final String codigo;
        public final String estado;

        Resultado(long monto, String nombre, String codigo, String estado) {
            this.monto = monto;
            this.nombre = nombre;
            this.codigo = codigo;
            this.estado = estado;
        }
    }

    /** Devuelve null si el aviso no es un pago recibido (o no trae monto). */
    public static Resultado parsear(String titulo, String texto) {
        String aviso = unir(titulo, texto);
        if (aviso.isEmpty() || DESCARTE.matcher(aviso).find()) {
            return null;
        }
        Matcher monto = MONTO.matcher(aviso);
        if (!monto.find()) {
            return null;
        }
        String numero = monto.group(1).replaceAll("[.,]+$", "");
        long centimos = aCentimos(numero);
        if (centimos <= 0) {
            return null;
        }
        String estado = TE_PAGARON.matcher(aviso).find() ? OK : DUDOSO;
        String nombre = nombreAntesDelVerbo(aviso);
        if (nombre == null) {
            nombre = nombreDespuesDelMonto(aviso, monto.start(1) + numero.length());
        }
        Matcher codigo = CODIGO.matcher(aviso);
        return new Resultado(centimos, nombre, codigo.find() ? codigo.group(1) : null, estado);
    }

    /**
     * Identifica un aviso: la misma clave, hora y texto dan el mismo id,
     * así un aviso que Android entrega dos veces cuenta una sola.
     */
    public static String idEvento(String clave, long cuando, String texto) {
        String base = (clave == null ? "" : clave) + '\u0000' + cuando + '\u0000' + (texto == null ? "" : texto);
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(base.getBytes(UTF8));
            StringBuilder hex = new StringBuilder(32);
            for (int i = 0; i < 16; i++) {
                hex.append(HEX[(hash[i] >> 4) & 0xf]).append(HEX[hash[i] & 0xf]);
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Título y texto en un solo bloque, con los espacios raros (no separables) como espacios normales. */
    static String unir(String titulo, String texto) {
        String t = limpio(titulo);
        String x = limpio(texto);
        if (t.isEmpty()) {
            return x;
        }
        return x.isEmpty() ? t : t + "\n" + x;
    }

    private static String limpio(String s) {
        if (s == null) {
            return "";
        }
        return s.replace(' ', ' ').replace(' ', ' ').replace(' ', ' ').trim();
    }

    /** "12.50" → 1250, "7,50" → 750, "1,250.00" → 125000, "1,250" → 125000. -1 si no se entiende. */
    static long aCentimos(String numero) {
        if (numero.isEmpty()) {
            return -1;
        }
        int punto = numero.lastIndexOf('.');
        int coma = numero.lastIndexOf(',');
        int separador = Math.max(punto, coma);
        String entero = numero;
        String decimales = "";
        if (separador >= 0) {
            String cola = numero.substring(separador + 1);
            // Con punto y coma, el último separa los céntimos. Con uno solo, 1 o 2 cifras al final
            // son céntimos (12.50, 7,50); 3 cifras son miles (1,250).
            if ((punto >= 0 && coma >= 0) || cola.length() <= 2) {
                entero = numero.substring(0, separador);
                decimales = cola;
            }
        }
        entero = entero.replace(".", "").replace(",", "");
        if (entero.isEmpty()) {
            entero = "0";
        }
        if (entero.length() > 9 || decimales.length() > 2 || !entero.matches("\\d+") || !decimales.matches("\\d*")) {
            return -1;
        }
        long soles = Long.parseLong(entero);
        long centimos = 0;
        if (!decimales.isEmpty()) {
            centimos = Long.parseLong(decimales.length() == 1 ? decimales + "0" : decimales);
        }
        return soles * 100 + centimos;
    }

    private static String nombreAntesDelVerbo(String aviso) {
        Matcher verbo = VERBO.matcher(aviso);
        if (!verbo.find()) {
            return null;
        }
        String[] partes = CORTE.split(aviso.substring(0, verbo.start()));
        for (int i = partes.length - 1; i >= 0; i--) {
            if (!partes[i].trim().isEmpty()) {
                return nombreValido(partes[i]);
            }
        }
        return null;
    }

    private static String nombreDespuesDelMonto(String aviso, int finMonto) {
        Matcher de = DE_NOMBRE.matcher(aviso);
        de.region(finMonto, aviso.length());
        return de.lookingAt() ? nombreValido(de.group(1)) : null;
    }

    private static String nombreValido(String crudo) {
        String nombre = QUITAR_YAPE.matcher(crudo.trim()).replaceFirst("");
        nombre = COLA.matcher(nombre).replaceFirst("");
        nombre = BORDES.matcher(nombre).replaceAll("");
        if (nombre.length() < 2 || nombre.length() > 60 || nombre.contains("S/")
                || !LETRA.matcher(nombre).find() || GENERICO.matcher(nombre).find()) {
            return null;
        }
        return nombre;
    }
}
