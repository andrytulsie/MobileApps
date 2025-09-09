#!/usr/bin/env python3
"""
KidCraft World Backend API Comprehensive Test Suite
Tests authentication, AI integration, database operations, and game management endpoints
"""

import asyncio
import aiohttp
import json
import os
from datetime import datetime
from typing import Dict, Any, Optional

# Load backend URL from frontend .env file
def load_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                    return line.split('=', 1)[1].strip()
    except FileNotFoundError:
        pass
    return "http://localhost:8001"

BASE_URL = load_backend_url()
API_BASE = f"{BASE_URL}/api"

class KidCraftAPITester:
    def __init__(self):
        self.session = None
        self.test_results = []
        self.auth_token = None
        self.test_user_id = None
        self.test_character_id = None
        
    async def __aenter__(self):
        self.session = aiohttp.ClientSession()
        return self
        
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        if self.session:
            await self.session.close()
    
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
    
    async def make_request(self, method: str, endpoint: str, data: Dict = None, headers: Dict = None) -> tuple[bool, Any]:
        """Make HTTP request and return (success, response_data)"""
        url = f"{API_BASE}{endpoint}"
        try:
            async with self.session.request(method, url, json=data, headers=headers) as response:
                response_data = await response.json()
                return response.status < 400, response_data
        except Exception as e:
            return False, {"error": str(e)}
    
    # ============= BASIC API HEALTH TESTS =============
    
    async def test_api_health(self):
        """Test basic API health check"""
        success, data = await self.make_request("GET", "/")
        expected_keys = ["message", "status"]
        
        if success and all(key in data for key in expected_keys):
            self.log_test("API Health Check", True, f"API is running: {data.get('message')}")
        else:
            self.log_test("API Health Check", False, "API health check failed", data)
    
    async def test_init_data(self):
        """Test initialization of default game data"""
        success, data = await self.make_request("POST", "/init-data")
        
        if success and "message" in data:
            self.log_test("Initialize Default Data", True, data.get("message"))
        else:
            self.log_test("Initialize Default Data", False, "Failed to initialize data", data)
    
    # ============= AUTHENTICATION TESTS =============
    
    async def test_user_registration_valid(self):
        """Test user registration with valid data"""
        user_data = {
            "username": "alice_builder",
            "email": "alice@example.com", 
            "password": "SecurePass123!",
            "age": 8,
            "parental_email": "parent@example.com"
        }
        
        success, data = await self.make_request("POST", "/auth/register", user_data)
        
        if success and "user" in data and "token" in data:
            self.auth_token = data["token"]
            self.test_user_id = data["user"]["id"]
            self.log_test("User Registration (Valid)", True, f"User registered: {data['user']['username']}")
        else:
            self.log_test("User Registration (Valid)", False, "Registration failed", data)
    
    async def test_user_registration_duplicate(self):
        """Test user registration with duplicate username"""
        user_data = {
            "username": "alice_builder",  # Same as previous test
            "email": "alice2@example.com",
            "password": "SecurePass123!",
            "age": 9,
            "parental_email": "parent2@example.com"
        }
        
        success, data = await self.make_request("POST", "/auth/register", user_data)
        
        if not success and "already exists" in data.get("detail", "").lower():
            self.log_test("User Registration (Duplicate)", True, "Correctly rejected duplicate user")
        else:
            self.log_test("User Registration (Duplicate)", False, "Should reject duplicate user", data)
    
    async def test_user_registration_invalid_age(self):
        """Test user registration with invalid age"""
        user_data = {
            "username": "invalid_age_user",
            "email": "invalid@example.com",
            "password": "SecurePass123!",
            "age": 15,  # Outside 5-12 range
            "parental_email": "parent@example.com"
        }
        
        success, data = await self.make_request("POST", "/auth/register", user_data)
        
        # Note: The current implementation doesn't validate age range, so this might pass
        # This is a potential issue to report
        if success:
            self.log_test("User Registration (Invalid Age)", False, "Should validate age range 5-12", data)
        else:
            self.log_test("User Registration (Invalid Age)", True, "Correctly rejected invalid age")
    
    async def test_user_login_valid(self):
        """Test user login with correct credentials"""
        login_data = {
            "username": "alice_builder",
            "password": "SecurePass123!"
        }
        
        success, data = await self.make_request("POST", "/auth/login", login_data)
        
        if success and "user" in data and "token" in data:
            self.auth_token = data["token"]  # Update token
            self.log_test("User Login (Valid)", True, f"Login successful for: {data['user']['username']}")
        else:
            self.log_test("User Login (Valid)", False, "Login failed", data)
    
    async def test_user_login_invalid(self):
        """Test user login with incorrect credentials"""
        login_data = {
            "username": "alice_builder",
            "password": "WrongPassword"
        }
        
        success, data = await self.make_request("POST", "/auth/login", login_data)
        
        if not success and "invalid" in data.get("detail", "").lower():
            self.log_test("User Login (Invalid)", True, "Correctly rejected invalid credentials")
        else:
            self.log_test("User Login (Invalid)", False, "Should reject invalid credentials", data)
    
    async def test_jwt_token_validation(self):
        """Test JWT token validation"""
        if not self.auth_token:
            self.log_test("JWT Token Validation", False, "No auth token available")
            return
        
        headers = {"Authorization": f"Bearer {self.auth_token}"}
        success, data = await self.make_request("GET", f"/progress/{self.test_user_id}", headers=headers)
        
        if success and "user" in data:
            self.log_test("JWT Token Validation", True, "Token validation successful")
        else:
            self.log_test("JWT Token Validation", False, "Token validation failed", data)
    
    # ============= AI INTEGRATION TESTS =============
    
    async def test_ai_story_generation(self):
        """Test AI story generation endpoint"""
        story_request = {
            "game_mode": "adventure",
            "difficulty": "easy",
            "character_name": "Alice",
            "user_age": 8
        }
        
        success, data = await self.make_request("POST", "/ai/story", story_request)
        
        if success and "story" in data and "game_mode" in data:
            self.log_test("AI Story Generation", True, f"Story generated for {data['game_mode']} mode")
        else:
            self.log_test("AI Story Generation", False, "AI story generation failed", data)
    
    async def test_ai_story_different_modes(self):
        """Test AI story generation for different game modes"""
        modes = ["racing", "battlefield", "adventure"]
        
        for mode in modes:
            story_request = {
                "game_mode": mode,
                "difficulty": "medium",
                "character_name": "TestHero",
                "user_age": 10
            }
            
            success, data = await self.make_request("POST", "/ai/story", story_request)
            
            if success and data.get("game_mode") == mode:
                self.log_test(f"AI Story Generation ({mode.title()})", True, f"Story generated for {mode}")
            else:
                self.log_test(f"AI Story Generation ({mode.title()})", False, f"Failed for {mode}", data)
    
    async def test_ai_building_suggestions(self):
        """Test AI building suggestions endpoint"""
        if not self.test_user_id:
            self.log_test("AI Building Suggestions", False, "No test user ID available")
            return
        
        suggestion_request = {
            "user_id": self.test_user_id,
            "game_mode": "racing",
            "current_level": 1,
            "preferred_style": "colorful"
        }
        
        success, data = await self.make_request("POST", "/ai/building-suggestions", suggestion_request)
        
        if success and "suggestions" in data:
            self.log_test("AI Building Suggestions", True, "Building suggestions generated")
        else:
            self.log_test("AI Building Suggestions", False, "AI suggestions failed", data)
    
    # ============= GAME DATA ENDPOINTS TESTS =============
    
    async def test_building_components_retrieval(self):
        """Test building components retrieval"""
        success, data = await self.make_request("GET", "/components")
        
        if success and isinstance(data, list):
            self.log_test("Building Components Retrieval", True, f"Retrieved {len(data)} components")
        else:
            self.log_test("Building Components Retrieval", False, "Failed to retrieve components", data)
    
    async def test_building_templates_retrieval(self):
        """Test building templates retrieval"""
        success, data = await self.make_request("GET", "/templates")
        
        if success and isinstance(data, list):
            self.log_test("Building Templates Retrieval", True, f"Retrieved {len(data)} templates")
        else:
            self.log_test("Building Templates Retrieval", False, "Failed to retrieve templates", data)
    
    async def test_building_templates_filtering(self):
        """Test building templates with filtering"""
        success, data = await self.make_request("GET", "/templates?game_mode=racing&difficulty=easy")
        
        if success and isinstance(data, list):
            self.log_test("Building Templates Filtering", True, f"Retrieved {len(data)} filtered templates")
        else:
            self.log_test("Building Templates Filtering", False, "Failed to filter templates", data)
    
    async def test_character_creation(self):
        """Test character creation"""
        if not self.test_user_id:
            self.log_test("Character Creation", False, "No test user ID available")
            return
        
        character_data = {
            "user_id": self.test_user_id,
            "name": "Alice Avatar",
            "avatar_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
            "skin_color": "#FFDBAC",
            "hair_color": "#8B4513",
            "clothing_color": "#4169E1",
            "accessories": ["hat", "glasses"]
        }
        
        success, data = await self.make_request("POST", "/characters", character_data)
        
        if success and "character" in data:
            self.test_character_id = data["character"]["id"]
            self.log_test("Character Creation", True, f"Character created: {data['character']['name']}")
        else:
            self.log_test("Character Creation", False, "Character creation failed", data)
    
    async def test_user_characters_retrieval(self):
        """Test user characters retrieval"""
        if not self.test_user_id:
            self.log_test("User Characters Retrieval", False, "No test user ID available")
            return
        
        success, data = await self.make_request("GET", f"/characters/{self.test_user_id}")
        
        if success and isinstance(data, list):
            self.log_test("User Characters Retrieval", True, f"Retrieved {len(data)} characters")
        else:
            self.log_test("User Characters Retrieval", False, "Failed to retrieve characters", data)
    
    async def test_user_build_saving(self):
        """Test user build saving"""
        if not self.test_user_id:
            self.log_test("User Build Saving", False, "No test user ID available")
            return
        
        build_data = {
            "user_id": self.test_user_id,
            "name": "Alice's Racing Car",
            "game_mode": "racing",
            "components_data": {
                "body": {"type": "block", "color": "#FF6B6B", "position": [0, 0, 0]},
                "wheels": [
                    {"type": "wheel", "color": "#343434", "position": [-1, -1, 0]},
                    {"type": "wheel", "color": "#343434", "position": [1, -1, 0]}
                ]
            },
            "image_base64": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
            "is_public": True
        }
        
        success, data = await self.make_request("POST", "/builds", build_data)
        
        if success and "build" in data:
            self.log_test("User Build Saving", True, f"Build saved: {data['build']['name']}")
        else:
            self.log_test("User Build Saving", False, "Build saving failed", data)
    
    async def test_user_builds_retrieval(self):
        """Test user builds retrieval"""
        if not self.test_user_id:
            self.log_test("User Builds Retrieval", False, "No test user ID available")
            return
        
        success, data = await self.make_request("GET", f"/builds/{self.test_user_id}")
        
        if success and isinstance(data, list):
            self.log_test("User Builds Retrieval", True, f"Retrieved {len(data)} builds")
        else:
            self.log_test("User Builds Retrieval", False, "Failed to retrieve builds", data)
    
    # ============= GAME SESSION TESTS =============
    
    async def test_game_session_creation(self):
        """Test game session creation"""
        if not self.test_user_id or not self.test_character_id:
            self.log_test("Game Session Creation", False, "Missing user or character ID")
            return
        
        session_data = {
            "user_id": self.test_user_id,
            "character_id": self.test_character_id,
            "game_mode": "racing",
            "play_mode": "single",
            "difficulty": "easy"
        }
        
        success, data = await self.make_request("POST", "/game-sessions", session_data)
        
        if success and "session" in data:
            self.test_session_id = data["session"]["id"]
            self.log_test("Game Session Creation", True, f"Session created: {data['session']['id']}")
        else:
            self.log_test("Game Session Creation", False, "Session creation failed", data)
    
    async def test_game_session_update(self):
        """Test game session update"""
        if not hasattr(self, 'test_session_id'):
            self.log_test("Game Session Update", False, "No test session ID available")
            return
        
        success, data = await self.make_request(
            "PUT", 
            f"/game-sessions/{self.test_session_id}?score=1500&time_played=300&completed=true"
        )
        
        if success and "message" in data:
            self.log_test("Game Session Update", True, "Session updated successfully")
        else:
            self.log_test("Game Session Update", False, "Session update failed", data)
    
    # ============= USER PROGRESS TESTS =============
    
    async def test_user_progress_valid(self):
        """Test user progress with valid user ID"""
        if not self.test_user_id:
            self.log_test("User Progress (Valid)", False, "No test user ID available")
            return
        
        success, data = await self.make_request("GET", f"/progress/{self.test_user_id}")
        
        if success and "user" in data and "stats" in data:
            stats = data["stats"]
            expected_stats = ["total_sessions", "completed_sessions", "total_builds", "completion_rate"]
            if all(stat in stats for stat in expected_stats):
                self.log_test("User Progress (Valid)", True, f"Progress retrieved with {stats['total_sessions']} sessions")
            else:
                self.log_test("User Progress (Valid)", False, "Missing expected stats", data)
        else:
            self.log_test("User Progress (Valid)", False, "Progress retrieval failed", data)
    
    async def test_user_progress_invalid(self):
        """Test user progress with invalid user ID"""
        success, data = await self.make_request("GET", "/progress/invalid-user-id")
        
        if not success and "not found" in data.get("detail", "").lower():
            self.log_test("User Progress (Invalid)", True, "Correctly rejected invalid user ID")
        else:
            self.log_test("User Progress (Invalid)", False, "Should reject invalid user ID", data)
    
    # ============= MAIN TEST RUNNER =============
    
    async def run_all_tests(self):
        """Run all test suites"""
        print(f"🚀 Starting KidCraft World Backend API Tests")
        print(f"📍 Testing API at: {API_BASE}")
        print("=" * 60)
        
        # Basic API Health Tests
        print("\n🏥 BASIC API HEALTH TESTS")
        await self.test_api_health()
        await self.test_init_data()
        
        # Authentication Tests
        print("\n🔐 AUTHENTICATION SYSTEM TESTS")
        await self.test_user_registration_valid()
        await self.test_user_registration_duplicate()
        await self.test_user_registration_invalid_age()
        await self.test_user_login_valid()
        await self.test_user_login_invalid()
        await self.test_jwt_token_validation()
        
        # AI Integration Tests
        print("\n🤖 AI INTEGRATION TESTS")
        await self.test_ai_story_generation()
        await self.test_ai_story_different_modes()
        await self.test_ai_building_suggestions()
        
        # Game Data Tests
        print("\n🎮 GAME DATA ENDPOINTS TESTS")
        await self.test_building_components_retrieval()
        await self.test_building_templates_retrieval()
        await self.test_building_templates_filtering()
        await self.test_character_creation()
        await self.test_user_characters_retrieval()
        await self.test_user_build_saving()
        await self.test_user_builds_retrieval()
        
        # Game Session Tests
        print("\n🎯 GAME SESSION TESTS")
        await self.test_game_session_creation()
        await self.test_game_session_update()
        
        # User Progress Tests
        print("\n📊 USER PROGRESS TRACKING TESTS")
        await self.test_user_progress_valid()
        await self.test_user_progress_invalid()
        
        # Summary
        self.print_summary()
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📋 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        failed = len(self.test_results) - passed
        
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📊 Total: {len(self.test_results)}")
        
        if failed > 0:
            print(f"\n🚨 FAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"   ❌ {result['test']}: {result['details']}")
        
        print(f"\n🎯 Success Rate: {(passed/len(self.test_results)*100):.1f}%")

async def main():
    """Main test runner"""
    async with KidCraftAPITester() as tester:
        await tester.run_all_tests()

if __name__ == "__main__":
    asyncio.run(main())