package org.junit;

/** Las comprobaciones de JUnit 4 que usan las pruebas, con los mismos nombres y mensajes. */
public final class Assert {

    private Assert() {
    }

    public static void fail(String mensaje) {
        throw new AssertionError(mensaje);
    }

    public static void assertTrue(boolean condicion) {
        assertTrue(null, condicion);
    }

    public static void assertTrue(String mensaje, boolean condicion) {
        if (!condicion) {
            fail(mensaje == null ? "se esperaba true" : mensaje);
        }
    }

    public static void assertFalse(boolean condicion) {
        assertFalse(null, condicion);
    }

    public static void assertFalse(String mensaje, boolean condicion) {
        if (condicion) {
            fail(mensaje == null ? "se esperaba false" : mensaje);
        }
    }

    public static void assertNull(Object valor) {
        assertNull(null, valor);
    }

    public static void assertNull(String mensaje, Object valor) {
        if (valor != null) {
            fail(prefijo(mensaje) + "expected null, but was:<" + valor + ">");
        }
    }

    public static void assertNotNull(Object valor) {
        assertNotNull(null, valor);
    }

    public static void assertNotNull(String mensaje, Object valor) {
        if (valor == null) {
            fail(prefijo(mensaje) + "expected not null");
        }
    }

    public static void assertEquals(long esperado, long real) {
        assertEquals(null, esperado, real);
    }

    public static void assertEquals(String mensaje, long esperado, long real) {
        if (esperado != real) {
            fail(prefijo(mensaje) + "expected:<" + esperado + "> but was:<" + real + ">");
        }
    }

    public static void assertEquals(Object esperado, Object real) {
        assertEquals(null, esperado, real);
    }

    public static void assertEquals(String mensaje, Object esperado, Object real) {
        boolean iguales = esperado == null ? real == null : esperado.equals(real);
        if (!iguales) {
            fail(prefijo(mensaje) + "expected:<" + esperado + "> but was:<" + real + ">");
        }
    }

    public static void assertNotEquals(Object noEsperado, Object real) {
        boolean iguales = noEsperado == null ? real == null : noEsperado.equals(real);
        if (iguales) {
            fail("Values should be different. Actual: " + real);
        }
    }

    private static String prefijo(String mensaje) {
        return mensaje == null ? "" : mensaje + " ";
    }
}
