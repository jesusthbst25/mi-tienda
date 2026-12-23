import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Comparator;

import org.junit.Test;

/**
 * Corre los métodos @Test de las clases que recibe y dice cuáles pasan.
 * Sale con código 1 si alguna falla (o si no encontró ninguna prueba).
 */
public final class CorrerPruebas {

    public static void main(String[] clases) throws Exception {
        int pasan = 0;
        int fallan = 0;
        for (String nombre : clases) {
            Class<?> clase = Class.forName(nombre);
            Method[] metodos = clase.getDeclaredMethods();
            Arrays.sort(metodos, Comparator.comparing(Method::getName));
            for (Method metodo : metodos) {
                if (!metodo.isAnnotationPresent(Test.class)) {
                    continue;
                }
                String id = clase.getSimpleName() + "." + metodo.getName();
                try {
                    metodo.invoke(clase.getDeclaredConstructor().newInstance());
                    pasan++;
                    System.out.println("  ok     " + id);
                } catch (InvocationTargetException e) {
                    fallan++;
                    Throwable causa = e.getCause();
                    System.out.println("  FALLA  " + id + ": " + causa);
                    for (StackTraceElement linea : causa.getStackTrace()) {
                        if (linea.getClassName().equals(clase.getName())) {
                            System.out.println("         en " + linea);
                            break;
                        }
                    }
                }
            }
        }
        int total = pasan + fallan;
        System.out.println(total + " pruebas: " + pasan + " pasan, " + fallan + " fallan");
        if (total == 0) {
            System.out.println("No se encontró ninguna prueba.");
        }
        System.exit(total > 0 && fallan == 0 ? 0 : 1);
    }
}
