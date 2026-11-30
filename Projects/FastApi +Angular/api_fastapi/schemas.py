from pydantic import BaseModel


class EstudianteCreate(BaseModel):
    nombre: str
    correo: str
    telefono: str
    direccion: str
    edad: int
    carrera: str


class EstudianteResponse(BaseModel):
    id: int
    nombre: str
    correo: str
    telefono: str
    direccion: str
    edad: int
    carrera: str

    class Config:
        from_attributes = True
