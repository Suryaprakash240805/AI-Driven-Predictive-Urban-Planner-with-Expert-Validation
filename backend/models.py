from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="user") # 'user', 'engineer', 'designer'
    
    projects = relationship("Project", back_populates="owner")

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String)
    project_type = Column(String) # 'private', 'complex', 'commercial'
    status = Column(String, default="draft")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    owner = relationship("User", back_populates="projects")
    land_parcel = relationship("LandParcel", back_populates="project", uselist=False)

class LandParcel(Base):
    __tablename__ = "land_parcels"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    coordinates = Column(JSON) # e.g. list of lat/lng objects
    dimensions = Column(JSON) # e.g. width, length, area
    verification_status = Column(String, default="pending") # pending, verified, rejected
    
    project = relationship("Project", back_populates="land_parcel")

class LayoutCandidate(Base):
    __tablename__ = "layout_candidates"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    geometry = Column(JSON)
    score = Column(Float)
    rationale = Column(String)
    status = Column(String, default="pending") # pending, approved, rejected
    
    project = relationship("Project", back_populates="layout_candidates")

Project.layout_candidates = relationship("LayoutCandidate", back_populates="project")
