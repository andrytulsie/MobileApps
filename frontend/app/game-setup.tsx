import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  StatusBar,
  ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function GameSetupScreen() {
  const params = useLocalSearchParams();
  const gameMode = params.mode as string;
  
  const [user, setUser] = useState(null);
  const [characters, setCharacters] = useState([]);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [selectedPlayMode, setSelectedPlayMode] = useState('single');
  const [selectedDifficulty, setSelectedDifficulty] = useState('easy');
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiStory, setAiStory] = useState('');

  const playModes = [
    { id: 'single', name: 'Single Player', description: 'Play alone', emoji: '👤' },
    { id: 'ai_opponent', name: 'vs AI', description: 'Challenge AI', emoji: '🤖' },
    { id: 'multiplayer', name: 'Multiplayer', description: 'Play with friends', emoji: '👥' }
  ];

  const difficulties = [
    { id: 'easy', name: 'Easy', description: 'Perfect for beginners', color: '#4ECDC4' },
    { id: 'medium', name: 'Medium', description: 'Good challenge', color: '#FFE066' },
    { id: 'hard', name: 'Hard', description: 'For experts', color: '#FF6B6B' }
  ];

  const gameModeInfo = {
    racing: {
      title: 'Racing Mode',
      description: 'Build fast vehicles and race to victory!',
      emoji: '🏁',
      color: '#FF6B6B'
    },
    battlefield: {
      title: 'Battlefield Mode', 
      description: 'Create strategic structures and battle!',
      emoji: '⚔️',
      color: '#4ECDC4'
    },
    adventure: {
      title: 'Adventure Mode',
      description: 'Explore magical worlds with AI stories!',
      emoji: '🗺️',
      color: '#45B7D1'
    }
  };

  useEffect(() => {
    loadUserData();
    loadCharacters();
    loadTemplates();
  }, [gameMode]);

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadCharacters = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      if (!userData) return;
      
      const userObj = JSON.parse(userData);
      const response = await fetch(`${BACKEND_URL}/api/characters/${userObj.id}`);
      
      if (response.ok) {
        const userCharacters = await response.json();
        setCharacters(userCharacters);
        if (userCharacters.length > 0) {
          setSelectedCharacter(userCharacters[0]);
        }
      }
    } catch (error) {
      console.error('Error loading characters:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/templates?game_mode=${gameMode}`);
      
      if (response.ok) {
        const templatesData = await response.json();
        setTemplates(templatesData);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
    }
  };

  const generateAIStory = async () => {
    if (!selectedCharacter || gameMode !== 'adventure') return;
    
    setLoading(true);
    
    try {
      const storyRequest = {
        game_mode: gameMode,
        difficulty: selectedDifficulty,
        character_name: selectedCharacter.name,
        user_age: user?.age || 8
      };

      const response = await fetch(`${BACKEND_URL}/api/ai/story`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storyRequest),
      });

      if (response.ok) {
        const data = await response.json();
        setAiStory(data.story);
      }
    } catch (error) {
      console.error('Error generating AI story:', error);
    } finally {
      setLoading(false);
    }
  };

  const startGame = async () => {
    if (!selectedCharacter) {
      Alert.alert('Error', 'Please select a character first');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Please log in to start a game session');
      return;
    }

    setLoading(true);

    try {
      // Create game session
      const sessionData = {
        user_id: user.id,
        character_id: selectedCharacter.id,
        game_mode: gameMode,
        play_mode: selectedPlayMode,
        template_id: selectedTemplate?.id || null,
        difficulty: selectedDifficulty,
        score: 0,
        time_played: 0,
        completed: false
      };

      const response = await fetch(`${BACKEND_URL}/api/game-sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sessionData),
      });

      if (response.ok) {
        const gameSession = await response.json();
        
        // Navigate to actual game screen
        router.push({
          pathname: '/gameplay',
          params: {
            sessionId: gameSession.session.id,
            gameMode,
            playMode: selectedPlayMode,
            difficulty: selectedDifficulty,
            characterId: selectedCharacter.id,
            templateId: selectedTemplate?.id || '',
            story: aiStory
          }
        });
      } else {
        throw new Error('Failed to create game session');
      }
    } catch (error) {
      console.error('Start game error:', error);
      Alert.alert('Error', 'Failed to start the game');
    } finally {
      setLoading(false);
    }
  };

  const currentGameMode = gameModeInfo[gameMode] || gameModeInfo.adventure;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient 
        colors={[currentGameMode.color, '#667eea']} 
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{currentGameMode.title}</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          
          {/* Game Mode Info */}
          <View style={styles.gameModeCard}>
            <Text style={styles.gameModeEmoji}>{currentGameMode.emoji}</Text>
            <Text style={styles.gameModeTitle}>{currentGameMode.title}</Text>
            <Text style={styles.gameModeDescription}>{currentGameMode.description}</Text>
          </View>

          {/* Character Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Choose Your Character</Text>
            {characters.length === 0 ? (
              <TouchableOpacity 
                style={styles.createCharacterButton}
                onPress={() => router.push('/character')}
              >
                <Text style={styles.createCharacterText}>+ Create Character First</Text>
              </TouchableOpacity>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {characters.map((character) => (
                  <TouchableOpacity
                    key={character.id}
                    style={[
                      styles.characterCard,
                      selectedCharacter?.id === character.id && styles.selectedCard
                    ]}
                    onPress={() => setSelectedCharacter(character)}
                  >
                    <Text style={styles.characterEmoji}>👤</Text>
                    <Text style={styles.characterName}>{character.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Play Mode Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Play Mode</Text>
            <View style={styles.optionsContainer}>
              {playModes.map((mode) => (
                <TouchableOpacity
                  key={mode.id}
                  style={[
                    styles.optionCard,
                    selectedPlayMode === mode.id && styles.selectedOptionCard
                  ]}
                  onPress={() => setSelectedPlayMode(mode.id)}
                >
                  <Text style={styles.optionEmoji}>{mode.emoji}</Text>
                  <Text style={styles.optionName}>{mode.name}</Text>
                  <Text style={styles.optionDescription}>{mode.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Difficulty Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Difficulty Level</Text>
            <View style={styles.optionsContainer}>
              {difficulties.map((diff) => (
                <TouchableOpacity
                  key={diff.id}
                  style={[
                    styles.difficultyCard,
                    { backgroundColor: diff.color },
                    selectedDifficulty === diff.id && styles.selectedDifficultyCard
                  ]}
                  onPress={() => setSelectedDifficulty(diff.id)}
                >
                  <Text style={styles.difficultyName}>{diff.name}</Text>
                  <Text style={styles.difficultyDescription}>{diff.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Templates (if available) */}
          {templates.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Choose Template (Optional)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity
                  style={[
                    styles.templateCard,
                    !selectedTemplate && styles.selectedCard
                  ]}
                  onPress={() => setSelectedTemplate(null)}
                >
                  <Text style={styles.templateEmoji}>🆓</Text>
                  <Text style={styles.templateName}>Free Build</Text>
                </TouchableOpacity>
                
                {templates.map((template) => (
                  <TouchableOpacity
                    key={template.id}
                    style={[
                      styles.templateCard,
                      selectedTemplate?.id === template.id && styles.selectedCard
                    ]}
                    onPress={() => setSelectedTemplate(template)}
                  >
                    <Text style={styles.templateEmoji}>📋</Text>
                    <Text style={styles.templateName}>{template.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* AI Story (for Adventure Mode) */}
          {gameMode === 'adventure' && selectedCharacter && (
            <View style={styles.section}>
              <View style={styles.storyHeader}>
                <Text style={styles.sectionTitle}>Your Adventure Story</Text>
                <TouchableOpacity 
                  style={styles.generateStoryButton}
                  onPress={generateAIStory}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.generateStoryText}>✨ Generate</Text>
                  )}
                </TouchableOpacity>
              </View>
              
              <View style={styles.storyContainer}>
                <Text style={styles.storyText}>
                  {aiStory || 'Tap "Generate" to create your personalized adventure story!'}
                </Text>
              </View>
            </View>
          )}

          {/* Start Game Button */}
          <View style={styles.startButtonContainer}>
            <TouchableOpacity
              style={[styles.startButton, loading && styles.disabledButton]}
              onPress={startGame}
              disabled={loading || !selectedCharacter}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.startButtonText}>
                  🚀 Start {currentGameMode.title}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  placeholder: {
    width: 60,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  gameModeCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  gameModeEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  gameModeTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  gameModeDescription: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.9,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  createCharacterButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
  },
  createCharacterText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  characterCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 80,
  },
  selectedCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 2,
    borderColor: '#fff',
  },
  characterEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  characterName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  optionsContainer: {
    gap: 12,
  },
  optionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedOptionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderWidth: 2,
    borderColor: '#fff',
  },
  optionEmoji: {
    fontSize: 20,
    marginRight: 12,
  },
  optionName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  optionDescription: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
  },
  difficultyCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  selectedDifficultyCard: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  difficultyName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  difficultyDescription: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  templateCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 100,
  },
  templateEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  templateName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  storyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  generateStoryButton: {
    backgroundColor: '#45B7D1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  generateStoryText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  storyContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 16,
    borderRadius: 12,
  },
  storyText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  startButtonContainer: {
    paddingVertical: 20,
  },
  startButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});