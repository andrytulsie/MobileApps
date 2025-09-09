import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  StatusBar,
  Dimensions,
  Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';

const { width, height } = Dimensions.get('window');
const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function GameplayScreen() {
  const params = useLocalSearchParams();
  const {
    sessionId,
    gameMode,
    playMode,
    difficulty,
    characterId,
    templateId,
    story
  } = params;

  const [gameTime, setGameTime] = useState(0);
  const [gameScore, setGameScore] = useState(0);
  const [gameProgress, setGameProgress] = useState(0);
  const [gameState, setGameState] = useState('playing'); // 'playing', 'paused', 'completed'
  const [showStory, setShowStory] = useState(!!story);
  
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const scoreAnimation = useRef(new Animated.Value(0)).current;
  const gameTimer = useRef<NodeJS.Timeout | null>(null);

  const gameModeConfig = {
    racing: {
      title: 'Racing Challenge',
      emoji: '🏁',
      color: '#FF6B6B',
      objectives: ['Build a fast vehicle', 'Race to the finish line', 'Beat your opponent'],
      maxScore: 3000
    },
    battlefield: {
      title: 'Battlefield Strategy',
      emoji: '⚔️', 
      color: '#4ECDC4',
      objectives: ['Build defensive structures', 'Plan your strategy', 'Defeat enemies'],
      maxScore: 2500
    },
    adventure: {
      title: 'Adventure Quest',
      emoji: '🗺️',
      color: '#45B7D1',
      objectives: ['Explore the world', 'Complete quests', 'Solve puzzles'],
      maxScore: 2000
    }
  };

  const currentGame = gameModeConfig[gameMode] || gameModeConfig.adventure;

  useEffect(() => {
    startGameTimer();
    return () => {
      if (gameTimer.current) {
        clearInterval(gameTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    // Animate progress bar
    Animated.timing(progressAnimation, {
      toValue: gameProgress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [gameProgress]);

  useEffect(() => {
    // Animate score
    Animated.timing(scoreAnimation, {
      toValue: gameScore,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [gameScore]);

  const startGameTimer = () => {
    gameTimer.current = setInterval(() => {
      if (gameState === 'playing') {
        setGameTime(prev => prev + 1);
        // Simulate game progress and score increases
        if (Math.random() > 0.7) {
          setGameScore(prev => Math.min(prev + Math.floor(Math.random() * 50), currentGame.maxScore));
          setGameProgress(prev => Math.min(prev + 1, 100));
        }
      }
    }, 1000);
  };

  const pauseGame = () => {
    setGameState('paused');
    Alert.alert(
      'Game Paused',
      'Take a break! Your progress is saved.',
      [
        { text: 'Resume', onPress: () => setGameState('playing') },
        { text: 'Quit Game', style: 'destructive', onPress: handleQuitGame }
      ]
    );
  };

  const completeGame = async () => {
    setGameState('completed');
    
    try {
      // Update game session
      const response = await fetch(
        `${BACKEND_URL}/api/game-sessions/${sessionId}?score=${gameScore}&time_played=${gameTime}&completed=true`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        showGameResults();
      }
    } catch (error) {
      console.error('Error completing game:', error);
      showGameResults();
    }
  };

  const showGameResults = () => {
    const rating = gameScore >= currentGame.maxScore * 0.8 ? '🌟🌟🌟' :
                  gameScore >= currentGame.maxScore * 0.6 ? '🌟🌟' : '🌟';
    
    Alert.alert(
      'Game Completed!',
      `${rating}\n\nScore: ${gameScore}\nTime: ${Math.floor(gameTime / 60)}:${(gameTime % 60).toString().padStart(2, '0')}\n\nGreat job! You've learned valuable problem-solving skills!`,
      [
        { text: 'Play Again', onPress: () => router.push('/game-setup') },
        { text: 'Home', onPress: () => router.push('/home') }
      ]
    );
  };

  const handleQuitGame = () => {
    Alert.alert(
      'Quit Game',
      'Are you sure you want to quit? Your progress will be saved.',
      [
        { text: 'Stay', style: 'cancel' },
        { text: 'Quit', style: 'destructive', onPress: () => router.push('/home') }
      ]
    );
  };

  const handleObjectiveComplete = (index: number) => {
    setGameScore(prev => prev + 200);
    setGameProgress(prev => Math.min(prev + 33, 100));
    
    if (gameProgress >= 90) {
      setTimeout(completeGame, 1000);
    }
  };

  const renderGameContent = () => {
    switch (gameMode) {
      case 'racing':
        return (
          <View style={styles.gameCanvas}>
            <Text style={styles.gameInstruction}>🏎️ Build your racing vehicle!</Text>
            <View style={styles.raceTrack}>
              <View style={[styles.raceCar, { left: `${gameProgress}%` }]}>
                <Text style={styles.raceCarEmoji}>🏎️</Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => handleObjectiveComplete(0)}
            >
              <Text style={styles.actionButtonText}>🚀 Boost!</Text>
            </TouchableOpacity>
          </View>
        );
      
      case 'battlefield':
        return (
          <View style={styles.gameCanvas}>
            <Text style={styles.gameInstruction}>🏰 Build your fortress!</Text>
            <View style={styles.battlefield}>
              <View style={styles.fortressGrid}>
                {[...Array(9)].map((_, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.gridCell}
                    onPress={() => handleObjectiveComplete(i)}
                  >
                    <Text style={styles.gridCellText}>
                      {i % 3 === 0 ? '🏰' : i % 2 === 0 ? '⚔️' : '🛡️'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        );
        
      case 'adventure':
        return (
          <View style={styles.gameCanvas}>
            <Text style={styles.gameInstruction}>🗺️ Explore the magical world!</Text>
            <View style={styles.adventureMap}>
              <TouchableOpacity 
                style={[styles.adventureSpot, { top: '20%', left: '30%' }]}
                onPress={() => handleObjectiveComplete(0)}
              >
                <Text style={styles.adventureEmoji}>🏔️</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.adventureSpot, { top: '50%', left: '60%' }]}
                onPress={() => handleObjectiveComplete(1)}
              >
                <Text style={styles.adventureEmoji}>🏰</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.adventureSpot, { top: '70%', left: '20%' }]}
                onPress={() => handleObjectiveComplete(2)}
              >
                <Text style={styles.adventureEmoji}>💎</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
        
      default:
        return (
          <View style={styles.gameCanvas}>
            <Text style={styles.gameInstruction}>🎮 Game starting...</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[currentGame.color, '#667eea']} style={styles.gradient}>
        
        {/* Story Modal */}
        {showStory && story && (
          <View style={styles.storyModal}>
            <View style={styles.storyContent}>
              <Text style={styles.storyTitle}>Your Adventure Begins!</Text>
              <Text style={styles.storyText}>{story}</Text>
              <TouchableOpacity 
                style={styles.storyButton}
                onPress={() => setShowStory(false)}
              >
                <Text style={styles.storyButtonText}>Start Adventure!</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Game Header */}
        <View style={styles.gameHeader}>
          <TouchableOpacity style={styles.pauseButton} onPress={pauseGame}>
            <Text style={styles.pauseButtonText}>⏸️</Text>
          </TouchableOpacity>
          
          <View style={styles.gameInfo}>
            <Text style={styles.gameTitle}>{currentGame.title}</Text>
            <Text style={styles.playModeText}>
              {playMode === 'single' ? '👤 Solo' : 
               playMode === 'ai_opponent' ? '🤖 vs AI' : '👥 Multiplayer'}
            </Text>
          </View>
          
          <TouchableOpacity style={styles.quitButton} onPress={handleQuitGame}>
            <Text style={styles.quitButtonText}>❌</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Bar */}
        <View style={styles.statsBar}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Score</Text>
            <Animated.Text style={styles.statValue}>
              {gameScore}
            </Animated.Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Time</Text>
            <Text style={styles.statValue}>
              {Math.floor(gameTime / 60)}:{(gameTime % 60).toString().padStart(2, '0')}
            </Text>
          </View>
          
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Progress</Text>
            <Text style={styles.statValue}>{gameProgress}%</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <Animated.View 
              style={[
                styles.progressFill,
                {
                  width: progressAnimation.interpolate({
                    inputRange: [0, 100],
                    outputRange: ['0%', '100%'],
                  }),
                }
              ]}
            />
          </View>
        </View>

        {/* Objectives */}
        <View style={styles.objectivesContainer}>
          <Text style={styles.objectivesTitle}>Objectives:</Text>
          {currentGame.objectives.map((objective, index) => (
            <View key={index} style={styles.objectiveItem}>
              <Text style={styles.objectiveEmoji}>
                {gameProgress > index * 33 ? '✅' : '🎯'}
              </Text>
              <Text style={styles.objectiveText}>{objective}</Text>
            </View>
          ))}
        </View>

        {/* Game Content */}
        <View style={styles.gameContent}>
          {renderGameContent()}
        </View>

        {/* Educational Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsText}>
            💡 {difficulty === 'easy' ? 'Take your time and explore!' :
                difficulty === 'medium' ? 'Think strategically about your moves!' :
                'Challenge yourself with creative solutions!'}
          </Text>
        </View>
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
  storyModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  storyContent: {
    backgroundColor: '#fff',
    margin: 20,
    padding: 20,
    borderRadius: 16,
    maxHeight: height * 0.7,
  },
  storyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  storyText: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 20,
  },
  storyButton: {
    backgroundColor: '#45B7D1',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  storyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  gameHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  pauseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseButtonText: {
    fontSize: 18,
  },
  gameInfo: {
    alignItems: 'center',
  },
  gameTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
  },
  playModeText: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
  },
  quitButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quitButtonText: {
    fontSize: 18,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginHorizontal: 20,
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginTop: 2,
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFE066',
    borderRadius: 4,
  },
  objectivesContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  objectivesTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  objectiveItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  objectiveEmoji: {
    fontSize: 16,
    marginRight: 8,
  },
  objectiveText: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  gameContent: {
    flex: 1,
    margin: 20,
  },
  gameCanvas: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gameInstruction: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  raceTrack: {
    width: '100%',
    height: 60,
    backgroundColor: '#666',
    borderRadius: 30,
    position: 'relative',
    marginBottom: 20,
  },
  raceCar: {
    position: 'absolute',
    top: 10,
    width: 40,
    height: 40,
  },
  raceCarEmoji: {
    fontSize: 32,
  },
  battlefield: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fortressGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 180,
    height: 180,
  },
  gridCell: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  gridCellText: {
    fontSize: 24,
  },
  adventureMap: {
    width: '100%',
    flex: 1,
    position: 'relative',
  },
  adventureSpot: {
    position: 'absolute',
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 230, 102, 0.8)',
    borderRadius: 25,
  },
  adventureEmoji: {
    fontSize: 24,
  },
  actionButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  tipsContainer: {
    backgroundColor: 'rgba(255, 230, 102, 0.9)',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
  },
  tipsText: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    fontWeight: '600',
  },
});