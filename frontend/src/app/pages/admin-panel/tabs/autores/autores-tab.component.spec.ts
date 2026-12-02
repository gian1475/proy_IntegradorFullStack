import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AutoresTabComponent } from './autores-tab.component';

// consulta de una tabla (01/12): la pestaña "Autores" muestra solo la tabla autor
describe('pestaña Autores del admin (consulta de una tabla)', () => {
  const API = 'http://localhost:8080/api';
  const autores = [
    { idAutor: 31, nombre: 'José María', apellido: 'Arguedas', nacionalidad: 'Peruana' },
    { idAutor: 3, nombre: 'Mario', apellido: 'Vargas Llosa', nacionalidad: 'Peruana' },
  ];
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AutoresTabComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('al abrir pide todos los autores y los muestra con sus cuatro columnas', () => {
    const fixture = TestBed.createComponent(AutoresTabComponent);
    fixture.detectChanges();
    http.expectOne(r => r.url === `${API}/autores/consulta` && r.params.get('texto') === '').flush(autores);
    fixture.detectChanges();

    const texto: string = fixture.nativeElement.textContent;
    expect(texto).toContain('Arguedas');
    expect(texto).toContain('Vargas Llosa');
    expect(texto).toContain('Peruana');
    expect(texto).toContain('2 autores');
  });

  it('busca con el texto escrito', () => {
    const fixture = TestBed.createComponent(AutoresTabComponent);
    fixture.detectChanges();
    http.expectOne(`${API}/autores/consulta?texto=`).flush(autores);

    fixture.componentInstance.texto = 'vargas';
    fixture.componentInstance.consultar();
    http.expectOne(r => r.url === `${API}/autores/consulta` && r.params.get('texto') === 'vargas').flush([autores[1]]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Arguedas');
    expect(fixture.nativeElement.textContent).toContain('1 autores');
  });

  it('si el servidor responde con error, muestra su mensaje', () => {
    const fixture = TestBed.createComponent(AutoresTabComponent);
    fixture.detectChanges();
    http.expectOne(`${API}/autores/consulta?texto=`)
      .flush({ mensaje: 'No tiene permisos para realizar esta acción' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No tiene permisos para realizar esta acción');
  });
});
