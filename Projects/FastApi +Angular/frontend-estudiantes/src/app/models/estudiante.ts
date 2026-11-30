export interface Estudiante {
  id: number;
  nombre: string;
  correo: string;
  telefono: string;
  direccion: string;
  edad: number;
  carrera: string;
}

export type EstudianteForm = Omit<Estudiante, 'id'>;