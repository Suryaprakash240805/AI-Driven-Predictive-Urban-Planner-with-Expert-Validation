from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    role: str = "user"

class UserCreate(UserBase):
    password: str

class GoogleAuthRequest(BaseModel):
    token: str
    role: str = "user"

class User(UserBase):
    id: int

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class LandParcelBase(BaseModel):
    coordinates: List[Dict[str, float]] # e.g. [{"lat": 12.3, "lng": 45.6}]
    dimensions: Dict[str, float] # e.g. {"width": 100, "length": 200, "area": 20000}

class LandParcelCreate(LandParcelBase):
    pass

class LandParcel(LandParcelBase):
    id: int
    project_id: int
    verification_status: str

    class Config:
        from_attributes = True

class ProjectBase(BaseModel):
    title: str
    project_type: str

class ProjectCreate(ProjectBase):
    land_parcel: LandParcelCreate

class LayoutCandidateBase(BaseModel):
    geometry: Dict[str, Any]
    score: float
    rationale: str
    status: str = "pending"

class LayoutCandidateCreate(LayoutCandidateBase):
    pass

class LayoutCandidate(LayoutCandidateBase):
    id: int
    project_id: int

    class Config:
        from_attributes = True

class Project(ProjectBase):
    id: int
    user_id: int
    status: str
    created_at: datetime
    land_parcel: Optional[LandParcel] = None
    layout_candidates: List[LayoutCandidate] = []

    class Config:
        from_attributes = True
