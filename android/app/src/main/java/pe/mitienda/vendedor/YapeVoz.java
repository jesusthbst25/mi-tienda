package pe.mitienda.vendedor;

import java.util.regex.Pattern;

/**
 * Lo que la app dice en voz alta cuando llega un Yape.
 * La demostración de la página dice lo mismo (textoVoz() en sitio/ejemplo/telefono.js).
 */
public final class YapeVoz {

    /** Lo que no se dice en voz alta: todo menos letras, tildes, espacios, apóstrofos y guiones. */
    private static final Pattern SIMBOLOS = Pattern.compile("[^\\p{L}\\p{M}' -]");

    private YapeVoz() {
    }

    public static String texto(long monto, String nombre, String codigo, String estado) {
        if (YapeParser.DUDOSO.equals(estado)) {
            return "Llegó un aviso de Yape. Revisa el monto en tu Yape.";
        }
        String dicho = nombreParaVoz(nombre);
        StringBuilder texto = new StringBuilder();
        texto.append(dicho.isEmpty() ? "Llegó un Yape." : "Yape de " + dicho + ".");
        texto.append(' ').append(montoEnPalabras(monto)).append('.');
        if (!vacio(codigo)) {
            texto.append(" Código ");
            for (int i = 0; i < codigo.length(); i++) {
                if (i > 0) {
                    texto.append(", ");
                }
                texto.append(codigo.charAt(i));
            }
            texto.append('.');
        }
        return texto.toString();
    }

    /** 1250 → "12 soles con 50 céntimos". */
    public static String montoEnPalabras(long centimos) {
        long soles = centimos / 100;
        long cent = centimos % 100;
        StringBuilder texto = new StringBuilder();
        if (soles > 0) {
            texto.append(soles).append(soles == 1 ? " sol" : " soles");
        }
        if (cent > 0) {
            if (texto.length() > 0) {
                texto.append(" con ");
            }
            texto.append(cent).append(cent == 1 ? " céntimo" : " céntimos");
        }
        return texto.length() > 0 ? texto.toString() : "0 soles";
    }

    /**
     * El nombre tal como se dice: sin el «*» con que Yape tapa el apellido («Rosa Per*»)
     * ni otros símbolos.
     */
    static String nombreParaVoz(String nombre) {
        if (nombre == null) {
            return "";
        }
        return SIMBOLOS.matcher(nombre).replaceAll(" ").replaceAll("\\s+", " ").trim();
    }

    private static boolean vacio(String s) {
        return s == null || s.isEmpty();
    }
}
