package com.alejandria.biblioteca.dao;

import com.alejandria.biblioteca.entity.Autor;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/**
 * CONSULTA DE UNA TABLA (01/12): la pestaña "Autores" del admin lee solo la tabla autor.
 * Contra la BD real (Neon), con los autores de la carga inicial. Solo lee: no cambia nada.
 */
@DisplayName("Consulta de una tabla: autores")
@SpringBootTest
@Transactional(readOnly = true)
class AutorDaoTest {

    @Autowired private AutorDao autorDao;

    @Test
    void sinTextoTraeTodosLosAutoresUnaVezCadaUno() {
        List<Autor> autores = autorDao.consultarAutores("");
        assertEquals(autorDao.count(), autores.size());
        assertEquals(autores.size(), autores.stream().map(Autor::getIdAutor).distinct().count());
    }

    // el texto se busca en el nombre, el apellido o la nacionalidad, sin importar mayúsculas
    @Test
    void filtraPorNombreApellidoONacionalidad() {
        Autor uno = autorDao.consultarAutores("").get(0);
        String parteApellido = uno.getApellido().toUpperCase().substring(0, Math.min(4, uno.getApellido().length()));

        List<Autor> encontrados = autorDao.consultarAutores(parteApellido);
        assertTrue(encontrados.contains(uno));
        assertTrue(encontrados.stream().allMatch(a -> contiene(a, parteApellido)));
    }

    @Test
    void unTextoQueNoExisteNoTraeNada() {
        assertTrue(autorDao.consultarAutores("zzz-no-existe-zzz").isEmpty());
    }

    private boolean contiene(Autor a, String texto) {
        String t = texto.toLowerCase();
        return a.getNombre().toLowerCase().contains(t) || a.getApellido().toLowerCase().contains(t)
                || (a.getNacionalidad() != null && a.getNacionalidad().toLowerCase().contains(t));
    }
}
