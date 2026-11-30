from sqlalchemy.orm import Session
from models import Estudiante


def obtener_estudiantes(db: Session):
    return db.query(Estudiante).all()


def obtener_estudiante(db: Session, estudiante_id: int):
    return db.query(
        Estudiante
    ).filter(
        Estudiante.id == estudiante_id
    ).first()


def crear_estudiante(db: Session, estudiante):
    nuevo = Estudiante(
        nombre=estudiante.nombre,
        correo=estudiante.correo,
        telefono=estudiante.telefono,
        direccion=estudiante.direccion,
        edad=estudiante.edad,
        carrera=estudiante.carrera
    )

    db.add(nuevo)
    db.commit()
    db.refresh(nuevo)

    return nuevo


def actualizar_estudiante(
    db: Session,
    estudiante_id: int,
    datos
):
    estudiante = db.query(
        Estudiante
    ).filter(
        Estudiante.id == estudiante_id
    ).first()

    if estudiante:
        estudiante.nombre = datos.nombre
        estudiante.correo = datos.correo
        estudiante.telefono = datos.telefono
        estudiante.direccion = datos.direccion
        estudiante.edad = datos.edad
        estudiante.carrera = datos.carrera

        db.commit()
        db.refresh(estudiante)

    return estudiante


def eliminar_estudiante(
    db: Session,
    estudiante_id: int
):
    estudiante = db.query(
        Estudiante
    ).filter(
        Estudiante.id == estudiante_id
    ).first()

    if estudiante:
        db.delete(estudiante)
        db.commit()

    return estudiante
