import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** Los selectores que están sueltos (fuera de @media), en el orden en que aparecen. */
function selectoresSueltos(css) {
  const sueltos = [];
  let nivel = 0;
  let texto = '';
  for (const letra of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (letra === '{') {
      if (nivel === 0 && !texto.trim().startsWith('@')) sueltos.push(texto.trim().replace(/\s+/g, ' '));
      nivel += 1;
      texto = '';
    } else if (letra === '}') {
      nivel -= 1;
      texto = '';
    } else {
      texto += letra;
    }
  }
  return sueltos;
}

// Pasó en la 2.4: el numerito de «Por comprar» y el detalle de la caja usaban el mismo nombre, y el detalle salió
// dentro de una mancha amarilla.
for (const hoja of ['web/css/app.css', 'sitio/pagina.css']) {
  test(`${hoja}: ningún nombre se usa para dos cosas distintas`, () => {
    const vistos = selectoresSueltos(readFileSync(new URL(`../../${hoja}`, import.meta.url), 'utf8'));
    assert.ok(vistos.length > 40, 'debería haber encontrado los estilos');
    assert.deepEqual(vistos.filter((s, i) => vistos.indexOf(s) !== i), []);
  });
}
