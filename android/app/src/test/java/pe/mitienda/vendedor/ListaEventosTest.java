package pe.mitienda.vendedor;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.junit.Test;

/** Los Yapes que esperan en el celular hasta que la pantalla los recibe. */
public class ListaEventosTest {

    private static final long DIA = 24L * 60 * 60 * 1000;

    private static EventoYape evento(String id, long at) {
        return new EventoYape(id, at, 500, "Rosa", "123", "ok", "Rosa te envió S/ 5");
    }

    private static List<String> ids(List<EventoYape> eventos) {
        List<String> ids = new ArrayList<>();
        for (EventoYape e : eventos) {
            ids.add(e.id);
        }
        return ids;
    }

    @Test
    public void unAvisoRepetidoSeGuardaUnaSolaVez() {
        ListaEventos lista = new ListaEventos();
        assertTrue(lista.agregar(evento("a", 1000)));
        assertFalse(lista.agregar(evento("a", 1000)));
        assertEquals(1, lista.todos().size());
        assertEquals(1, lista.pendientes().size());
    }

    @Test
    public void confirmarLosSacaDePendientesPeroNoSeRepiten() {
        ListaEventos lista = new ListaEventos();
        lista.agregar(evento("a", 1000));
        lista.agregar(evento("b", 2000));
        lista.agregar(evento("c", 3000));
        lista.confirmar(Arrays.asList("a", "c", "no-existe"));
        assertEquals(Arrays.asList("b"), ids(lista.pendientes()));
        assertFalse(lista.agregar(evento("a", 1000)));
    }

    @Test
    public void pendientesVanDelMasAntiguoAlMasNuevo() {
        ListaEventos lista = new ListaEventos();
        lista.agregar(evento("b", 2000));
        lista.agregar(evento("a", 1000));
        assertEquals(Arrays.asList("a", "b"), ids(lista.pendientes()));
    }

    @Test
    public void podarBorraLosEntregadosDeHaceMasDeTreintaDias() {
        long ahora = 100 * DIA;
        ListaEventos lista = new ListaEventos();
        lista.agregar(evento("viejo-entregado", ahora - 31 * DIA));
        lista.agregar(evento("viejo-pendiente", ahora - 31 * DIA));
        lista.agregar(evento("reciente-entregado", ahora - DIA));
        lista.confirmar(Arrays.asList("viejo-entregado", "reciente-entregado"));
        lista.podar(ahora);
        assertEquals(Arrays.asList("viejo-pendiente", "reciente-entregado"), ids(lista.todos()));
    }

    @Test
    public void podarGuardaComoMucho500EmpezandoPorLosEntregados() {
        ListaEventos lista = new ListaEventos();
        List<String> entregados = new ArrayList<>();
        for (int i = 0; i < 510; i++) {
            lista.agregar(evento("e" + i, 1000L * i));
            if (i >= 3) {
                entregados.add("e" + i);
            }
        }
        lista.confirmar(entregados);
        lista.podar(1000L * 600);
        List<String> quedan = ids(lista.todos());
        assertEquals(500, quedan.size());
        assertEquals(Arrays.asList("e0", "e1", "e2"), ids(lista.pendientes()));
        assertFalse(quedan.contains("e3"));
        assertFalse(quedan.contains("e12"));
        assertTrue(quedan.contains("e13"));
    }
}
