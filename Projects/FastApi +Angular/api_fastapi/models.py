from sqlalchemy import Column, Integer, String
from database import Base


class Estudiante(Base):
    __tablename__ = "Estudiantes"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    correo = Column(String, unique=True, nullable=False)
    telefono = Column(String)
    direccion = Column(String)
    edad = Column(Integer)
    carrera = Column(String)
