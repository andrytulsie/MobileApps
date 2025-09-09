from fastapi import FastAPI, APIRouter, HTTPException, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
from emergentintegrations.llm.chat import LlmChat, UserMessage
import bcrypt
import jwt
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="KidCraft World API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# JWT Secret
JWT_SECRET = "kidcraft_world_secret_key_2025"

# AI Chat Setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# ============= MODELS =============

class GameMode(str, Enum):
    BATTLEFIELD = "battlefield"
    RACING = "racing"
    ADVENTURE = "adventure"

class PlayMode(str, Enum):
    SINGLE = "single"
    MULTIPLAYER = "multiplayer"
    AI_OPPONENT = "ai_opponent"

class DifficultyLevel(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    age: int
    parental_email: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    email: str
    age: int
    parental_email: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    total_play_time: int = 0  # in minutes
    level: int = 1
    experience_points: int = 0
    achievements: List[str] = []
    preferred_difficulty: DifficultyLevel = DifficultyLevel.EASY

class Character(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    avatar_base64: str  # base64 encoded image
    skin_color: str = "#FFDBAC"
    hair_color: str = "#8B4513"
    clothing_color: str = "#4169E1"
    accessories: List[str] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True

class BuildingComponent(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str  # "block", "wheel", "weapon", "decoration"
    name: str
    description: str
    image_base64: str
    category: str  # "building", "vehicle", "character"
    unlock_level: int = 1
    color_variants: List[str] = []

class BuildingTemplate(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    game_mode: GameMode
    difficulty: DifficultyLevel
    components_used: List[str]  # component IDs
    thumbnail_base64: str
    instructions: List[str]
    created_by: str = "system"  # or user_id
    is_featured: bool = False

class UserBuild(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    game_mode: GameMode
    components_data: Dict[str, Any]  # structured building data
    image_base64: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    likes: int = 0
    is_public: bool = True

class GameSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    character_id: str
    game_mode: GameMode
    play_mode: PlayMode
    build_id: Optional[str] = None
    template_id: Optional[str] = None
    difficulty: DifficultyLevel
    score: int = 0
    time_played: int = 0  # in seconds
    completed: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    ended_at: Optional[datetime] = None

class AIStoryRequest(BaseModel):
    game_mode: GameMode
    difficulty: DifficultyLevel
    character_name: str
    user_age: int

class AIBuildingSuggestion(BaseModel):
    user_id: str
    game_mode: GameMode
    current_level: int
    preferred_style: Optional[str] = None

# ============= AUTHENTICATION =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str) -> str:
    payload = {"user_id": user_id, "exp": datetime.utcnow().timestamp() + 86400 * 7}  # 7 days
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

async def get_current_user(token: str = None) -> Optional[User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id})
        return User(**user) if user else None
    except:
        return None

# ============= API ENDPOINTS =============

@api_router.get("/")
async def root():
    return {"message": "KidCraft World API v1.0", "status": "running"}

# Authentication endpoints
@api_router.post("/auth/register")
async def register_user(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"$or": [{"username": user_data.username}, {"email": user_data.email}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already exists")
    
    # Hash password
    hashed_password = hash_password(user_data.password)
    
    # Create user
    user = User(
        username=user_data.username,
        email=user_data.email,
        age=user_data.age,
        parental_email=user_data.parental_email
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create JWT token
    token = create_jwt_token(user.id)
    
    return {
        "user": user,
        "token": token,
        "message": "User registered successfully"
    }

@api_router.post("/auth/login")
async def login_user(login_data: UserLogin):
    user = await db.users.find_one({"username": login_data.username})
    if not user or not verify_password(login_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token(user["id"])
    user_obj = User(**{k: v for k, v in user.items() if k != "password"})
    
    return {
        "user": user_obj,
        "token": token,
        "message": "Login successful"
    }

# Character management
@api_router.post("/characters")
async def create_character(character_data: Character):
    await db.characters.insert_one(character_data.dict())
    return {"character": character_data, "message": "Character created successfully"}

@api_router.get("/characters/{user_id}")
async def get_user_characters(user_id: str):
    characters = await db.characters.find({"user_id": user_id}).to_list(100)
    return [Character(**char) for char in characters]

# Building components and templates
@api_router.get("/components")
async def get_building_components():
    components = await db.building_components.find().to_list(1000)
    return [BuildingComponent(**comp) for comp in components]

@api_router.get("/templates")
async def get_building_templates(game_mode: Optional[GameMode] = None, difficulty: Optional[DifficultyLevel] = None):
    filter_criteria = {}
    if game_mode:
        filter_criteria["game_mode"] = game_mode
    if difficulty:
        filter_criteria["difficulty"] = difficulty
    
    templates = await db.building_templates.find(filter_criteria).to_list(100)
    return [BuildingTemplate(**template) for template in templates]

# User builds
@api_router.post("/builds")
async def save_user_build(build_data: UserBuild):
    await db.user_builds.insert_one(build_data.dict())
    return {"build": build_data, "message": "Build saved successfully"}

@api_router.get("/builds/{user_id}")
async def get_user_builds(user_id: str):
    builds = await db.user_builds.find({"user_id": user_id}).to_list(100)
    return [UserBuild(**build) for build in builds]

# Game sessions
@api_router.post("/game-sessions")
async def create_game_session(session_data: GameSession):
    await db.game_sessions.insert_one(session_data.dict())
    return {"session": session_data, "message": "Game session created"}

@api_router.put("/game-sessions/{session_id}")
async def update_game_session(session_id: str, score: int, time_played: int, completed: bool = False):
    update_data = {
        "score": score,
        "time_played": time_played,
        "completed": completed
    }
    if completed:
        update_data["ended_at"] = datetime.utcnow()
    
    await db.game_sessions.update_one({"id": session_id}, {"$set": update_data})
    return {"message": "Game session updated"}

# AI Integration endpoints
@api_router.post("/ai/story")
async def generate_story(story_request: AIStoryRequest):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"story_{uuid.uuid4()}",
            system_message=f"""You are a creative storyteller for kids aged {story_request.user_age}. 
            Create an engaging, age-appropriate adventure story for a {story_request.game_mode} game mode.
            The story should be exciting but not scary, educational, and encourage creativity and problem-solving.
            Keep it under 200 words and make it interactive."""
        ).with_model("openai", "gpt-4o-mini")

        user_message = UserMessage(
            text=f"Create an adventure story for {story_request.character_name} in a {story_request.game_mode} scenario. Difficulty: {story_request.difficulty}. Make it fun and educational!"
        )

        response = await chat.send_message(user_message)
        
        return {
            "story": response,
            "game_mode": story_request.game_mode,
            "difficulty": story_request.difficulty
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI story generation failed: {str(e)}")

@api_router.post("/ai/building-suggestions")
async def get_building_suggestions(suggestion_request: AIBuildingSuggestion):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"suggestions_{uuid.uuid4()}",
            system_message="""You are a creative building assistant for kids. Provide 3 fun, creative building suggestions 
            that are appropriate for the user's level and game mode. Focus on educational value and creativity.
            Format your response as a JSON array with objects containing 'name', 'description', and 'components' fields."""
        ).with_model("openai", "gpt-4o-mini")

        user_message = UserMessage(
            text=f"Suggest 3 creative builds for {suggestion_request.game_mode} mode, level {suggestion_request.current_level}. Style: {suggestion_request.preferred_style or 'any'}."
        )

        response = await chat.send_message(user_message)
        
        return {
            "suggestions": response,
            "game_mode": suggestion_request.game_mode,
            "level": suggestion_request.current_level
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI suggestions failed: {str(e)}")

# User progress tracking
@api_router.get("/progress/{user_id}")
async def get_user_progress(user_id: str):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user stats
    total_sessions = await db.game_sessions.count_documents({"user_id": user_id})
    completed_sessions = await db.game_sessions.count_documents({"user_id": user_id, "completed": True})
    total_builds = await db.user_builds.count_documents({"user_id": user_id})
    
    return {
        "user": User(**{k: v for k, v in user.items() if k != "password"}),
        "stats": {
            "total_sessions": total_sessions,
            "completed_sessions": completed_sessions,
            "total_builds": total_builds,
            "completion_rate": (completed_sessions / total_sessions * 100) if total_sessions > 0 else 0
        }
    }

# Initialize default data
@api_router.post("/init-data")
async def initialize_default_data():
    # Check if data already exists
    existing_components = await db.building_components.count_documents({})
    if existing_components > 0:
        return {"message": "Data already initialized"}
    
    # Create default building components
    default_components = [
        BuildingComponent(
            type="block",
            name="Basic Block",
            description="A simple building block",
            image_base64="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjRkY2QjZCIiByeD0iOCIvPgo8L3N2Zz4K",
            category="building",
            color_variants=["#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4"]
        ),
        BuildingComponent(
            type="wheel",
            name="Racing Wheel",
            description="Fast wheels for vehicles",
            image_base64="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMzAiIGZpbGw9IiMzNDM0MzQiLz4KPGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjAiIGZpbGw9IiM2QTZBNkEiLz4KPC9zdmc+Cg==",
            category="vehicle",
            color_variants=["#343434", "#8B4513", "#FF6B6B"]
        ),
    ]
    
    for component in default_components:
        await db.building_components.insert_one(component.dict())
    
    # Create default templates
    default_templates = [
        BuildingTemplate(
            name="Simple Car",
            description="A basic car for racing mode",
            game_mode=GameMode.RACING,
            difficulty=DifficultyLevel.EASY,
            components_used=[default_components[0].id, default_components[1].id],
            thumbnail_base64="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjY0IiB2aWV3Qm94PSIwIDAgMTI4IDY0IiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgo8cmVjdCB4PSIxNiIgeT0iMTYiIHdpZHRoPSI5NiIgaGVpZ2h0PSIyNCIgZmlsbD0iI0ZGNkI2QiIgcng9IjgiLz4KPGNpcmNsZSBjeD0iMzIiIGN5PSI0OCIgcj0iMTIiIGZpbGw9IiMzNDM0MzQiLz4KPGNpcmNsZSBjeD0iOTYiIGN5PSI0OCIgcj0iMTIiIGZpbGw9IiMzNDM0MzQiLz4KPC9zdmc+Cg==",
            instructions=["Place the car body", "Add wheels to the bottom", "You're ready to race!"]
        ),
    ]
    
    for template in default_templates:
        await db.building_templates.insert_one(template.dict())
    
    return {"message": "Default data initialized successfully"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()