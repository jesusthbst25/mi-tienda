package pe.mitienda.vendedor;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;

/**
 * Los Yapes que llegaron al celular. Esperan aquí hasta que la pantalla los recibe;
 * los ya entregados se recuerdan un tiempo para que un aviso repetido no cuente dos veces.
 */
public final class ListaEventos {

    public static final long TREINTA_DIAS = 30L * 24 * 60 * 60 * 1000;
    public static final int MAXIMO = 500;

    private static final Comparator<EventoYape> POR_HORA = new Comparator<EventoYape>() {
        @Override
        public int compare(EventoYape a, EventoYape b) {
            return a.at < b.at ? -1 : (a.at == b.at ? 0 : 1);
        }
    };

    private final List<EventoYape> eventos = new ArrayList<>();

    /** false si ya estaba (el mismo aviso entregado dos veces). */
    public boolean agregar(EventoYape evento) {
        for (EventoYape e : eventos) {
            if (e.id.equals(evento.id)) {
                return false;
            }
        }
        eventos.add(evento);
        return true;
    }

    /** Los que la pantalla todavía no recibió, del más antiguo al más nuevo. */
    public List<EventoYape> pendientes() {
        List<EventoYape> pendientes = new ArrayList<>();
        for (EventoYape e : eventos) {
            if (!e.entregado) {
                pendientes.add(e);
            }
        }
        Collections.sort(pendientes, POR_HORA);
        return pendientes;
    }

    public void confirmar(Collection<String> ids) {
        Set<String> entregados = new HashSet<>(ids);
        for (EventoYape e : eventos) {
            if (entregados.contains(e.id)) {
                e.entregado = true;
            }
        }
    }

    /** Borra los entregados de hace más de 30 días y deja como mucho 500, empezando por los entregados. */
    public void podar(long ahora) {
        Iterator<EventoYape> it = eventos.iterator();
        while (it.hasNext()) {
            EventoYape e = it.next();
            if (e.entregado && ahora - e.at > TREINTA_DIAS) {
                it.remove();
            }
        }
        int sobran = eventos.size() - MAXIMO;
        if (sobran <= 0) {
            return;
        }
        List<EventoYape> porHora = new ArrayList<>(eventos);
        Collections.sort(porHora, POR_HORA);
        for (EventoYape e : porHora) {
            if (sobran > 0 && e.entregado && eventos.remove(e)) {
                sobran--;
            }
        }
        // Solo si hay más de 500 sin entregar (la pantalla no se abrió en días) se van los más antiguos.
        for (EventoYape e : porHora) {
            if (sobran > 0 && eventos.remove(e)) {
                sobran--;
            }
        }
    }

    /** Todos, en el orden en que llegaron (para guardarlos). */
    public List<EventoYape> todos() {
        return Collections.unmodifiableList(new ArrayList<>(eventos));
    }
}
