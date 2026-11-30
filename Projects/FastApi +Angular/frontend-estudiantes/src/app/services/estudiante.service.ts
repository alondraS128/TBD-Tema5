import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Estudiante, EstudianteForm } from '../models/estudiante';

@Injectable({ providedIn: 'root' })
export class EstudianteService {
  private http = inject(HttpClient);
  private url = 'http://localhost:8000/estudiantes';

  listar(): Observable<Estudiante[]> {
    return this.http.get<Estudiante[]>(this.url);
  }

  crear(datos: EstudianteForm): Observable<Estudiante> {
    return this.http.post<Estudiante>(this.url, datos);
  }

  actualizar(id: number, datos: EstudianteForm): Observable<Estudiante> {
    return this.http.put<Estudiante>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number): Observable<Estudiante> {
    return this.http.delete<Estudiante>(`${this.url}/${id}`);
  }
}