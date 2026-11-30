from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database import SessionLocal, engine, Base

import crud
import schemas

Base.metadata.create_all(bind=engine)

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


@app.get("/")
def inicio():
    return {
        "mensaje": "API Estudiantes funcionando"
    }


@app.get("/estudiantes")
def listar_estudiantes(
    db: Session = Depends(get_db)
):
    return crud.obtener_estudiantes(db)


@app.get("/estudiantes/{id}")
def buscar_estudiante(
    id: int,
    db: Session = Depends(get_db)
):
    return crud.obtener_estudiante(db, id)


@app.post("/estudiantes")
def crear_estudiante(
    estudiante: schemas.EstudianteCreate,
    db: Session = Depends(get_db)
):
    return crud.crear_estudiante(
        db,
        estudiante
    )


@app.put("/estudiantes/{id}")
def actualizar_estudiante(
    id: int,
    estudiante: schemas.EstudianteCreate,
    db: Session = Depends(get_db)
):
    return crud.actualizar_estudiante(
        db,
        id,
        estudiante
    )


@app.delete("/estudiantes/{id}")
def eliminar_estudiante(
    id: int,
    db: Session = Depends(get_db)
):
    return crud.eliminar_estudiante(
        db,
        id
    )
