package pe.mitienda.vendedor;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;

/**
 * Presta un solo archivo, la copia que el dueño quiere mandarse, a la app que elija (WhatsApp, Drive...).
 * No es público: solo lo abre quien recibe el permiso al compartir.
 */
public final class CopiaProvider extends ContentProvider {

    static final Uri URI = Uri.parse("content://pe.mitienda.vendedor.copia/mi-tienda-copia.json");

    static File archivo(Context contexto) {
        return new File(contexto.getCacheDir(), "mi-tienda-copia.json");
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String modo) throws FileNotFoundException {
        if (!URI.equals(uri) || !"r".equals(modo)) {
            throw new FileNotFoundException("Solo se puede leer la copia");
        }
        return ParcelFileDescriptor.open(archivo(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }

    @Override
    public Cursor query(Uri uri, String[] columnas, String donde, String[] valores, String orden) {
        String[] pedidas = columnas != null ? columnas : new String[] {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        Object[] fila = new Object[pedidas.length];
        for (int i = 0; i < pedidas.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(pedidas[i])) {
                fila[i] = "mi-tienda-copia.json";
            } else if (OpenableColumns.SIZE.equals(pedidas[i])) {
                fila[i] = archivo(getContext()).length();
            }
        }
        MatrixCursor cursor = new MatrixCursor(pedidas, 1);
        cursor.addRow(fila);
        return cursor;
    }

    @Override
    public String getType(Uri uri) {
        return "application/json";
    }

    @Override
    public Uri insert(Uri uri, ContentValues valores) {
        return null;
    }

    @Override
    public int update(Uri uri, ContentValues valores, String donde, String[] args) {
        return 0;
    }

    @Override
    public int delete(Uri uri, String donde, String[] args) {
        return 0;
    }
}
