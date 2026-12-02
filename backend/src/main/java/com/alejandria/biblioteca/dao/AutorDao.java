package com.alejandria.biblioteca.dao;

import com.alejandria.biblioteca.entity.Autor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AutorDao extends JpaRepository<Autor, Integer> {

    /**
     * CONSULTA DE UNA TABLA (01/12): solo la tabla autor, sin JOIN.
     * texto vacio = todos; si no, lo busca en el nombre, el apellido o la nacionalidad (ILIKE: sin importar mayusculas).
     */
    // consulta una tabla (autores): SELECT ... FROM autor WHERE ... (pestaña "Autores" del admin)
    @Query(value = "SELECT id_autor, nombre, apellido, nacionalidad "
                 + "FROM autor "
                 + "WHERE :texto = '' "
                 + "   OR nombre ILIKE CONCAT('%', :texto, '%') "
                 + "   OR apellido ILIKE CONCAT('%', :texto, '%') "
                 + "   OR nacionalidad ILIKE CONCAT('%', :texto, '%') "
                 + "ORDER BY apellido, nombre", nativeQuery = true)
    List<Autor> consultarAutores(@Param("texto") String texto);
}
