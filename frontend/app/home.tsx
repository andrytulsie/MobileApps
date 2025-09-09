import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Dimensions,
  Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');
const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface User {
  id: string;
  username: string;
  email: string;
  age: number;
  level: number;
  experience_points: number;
  achievements: string[];
}

export default function HomeScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  
  // Animated values for modern effects
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    loadUserData();
    initializeAppData();
    startAnimations();
  }, []);

  const startAnimations = () => {
    // Pulse animation for AI elements
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 3000,
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 3000,
          useNativeDriver: false,
        }),
      ])
    ).start();

    // Slide in animation
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  };

  const loadUserData = async () => {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      const token = await AsyncStorage.getItem('user_token');
      
      if (userData && token) {
        setUser(JSON.parse(userData));
      } else {
        setIsGuest(true);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      setIsGuest(true);
    }
    setLoading(false);
  };

  const initializeAppData = async () => {
    try {
      console.log('Initializing app data...');
      const response = await fetch(`${BACKEND_URL}/api/init-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        console.log('App data initialized successfully');
      }
    } catch (error) {
      console.error('Error initializing app data:', error);
    }
  };

  const handleGameMode = (mode: string) => {
    router.push({
      pathname: '/game-setup',
      params: { mode }
    });
  };

  const handleProfile = () => {
    if (isGuest) {
      Alert.alert(
        'Create Account',
        'Create an account to track your progress and save your creations!',
        [
          { text: 'Maybe Later', style: 'cancel' },
          { text: 'Sign Up', onPress: () => router.push('/auth') }
        ]
      );
    } else {
      router.push('/profile');
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.multiRemove(['user_token', 'user_data']);
            router.replace('/');
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading your adventure...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#0a0a0a', '#1a1a2e', '#16213e', '#0f3460']}
        style={styles.gradient}
      >
        <ScrollView style={styles.scrollView}>
          
          {/* Futuristic Header */}
          <Animated.View style={[styles.header, { transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.headerContent}>
              <View style={styles.aiIndicator}>
                <Animated.View style={[styles.aiCore, { transform: [{ scale: pulseAnim }] }]}>
                  <Text style={styles.aiCoreText}>🤖</Text>
                </Animated.View>
                <View style={styles.aiRings}>
                  <Animated.View style={[styles.aiRing, { opacity: glowAnim }]} />
                  <Animated.View style={[styles.aiRing2, { opacity: glowAnim }]} />
                </View>
              </View>
              
              <View style={styles.userInfo}>
                <Text style={styles.welcomeText}>
                  {isGuest ? 'AI Assistant Ready' : `Welcome, ${user?.username}!`}
                </Text>
                <Text style={styles.subText}>
                  {isGuest 
                    ? 'Neural Networks Initialized' 
                    : `Neural Level ${user?.level || 1} • ${user?.experience_points || 0} XP`
                  }
                </Text>
              </View>
              
              <View style={styles.headerButtons}>
                <TouchableOpacity style={styles.neuralButton} onPress={handleProfile}>
                  <Animated.View style={[styles.neuralGlow, { opacity: glowAnim }]} />
                  <Text style={styles.neuralButtonText}>
                    {isGuest ? '👤' : '🧠'}
                  </Text>
                </TouchableOpacity>
                
                {!isGuest && (
                  <TouchableOpacity style={styles.quantumButton} onPress={handleLogout}>
                    <Text style={styles.quantumButtonText}>⚡</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </Animated.View>

          {/* AI Status Panel */}
          {!isGuest && user && (
            <Animated.View style={[styles.aiStatusPanel, { transform: [{ translateY: slideAnim }] }]}>
              <LinearGradient
                colors={['rgba(0, 255, 255, 0.1)', 'rgba(0, 100, 255, 0.1)']}
                style={styles.statusPanelGradient}
              >
                <Text style={styles.statusTitle}>🧠 Neural Analytics</Text>
                <View style={styles.statusGrid}>
                  <View style={styles.statusItem}>
                    <Text style={styles.statusValue}>{user.achievements?.length || 0}</Text>
                    <Text style={styles.statusLabel}>Achievements</Text>
                    <View style={styles.statusBar}>
                      <View style={[styles.statusFill, { width: `${Math.min((user.achievements?.length || 0) * 20, 100)}%` }]} />
                    </View>
                  </View>
                  <View style={styles.statusItem}>
                    <Text style={styles.statusValue}>{user.level || 1}</Text>
                    <Text style={styles.statusLabel}>Neural Level</Text>
                    <View style={styles.statusBar}>
                      <View style={[styles.statusFill, { width: `${Math.min((user.level || 1) * 10, 100)}%` }]} />
                    </View>
                  </View>
                  <View style={styles.statusItem}>
                    <Text style={styles.statusValue}>{user.experience_points || 0}</Text>
                    <Text style={styles.statusLabel}>Experience</Text>
                    <View style={styles.statusBar}>
                      <View style={[styles.statusFill, { width: `${Math.min((user.experience_points || 0) / 50, 100)}%` }]} />
                    </View>
                  </View>
                </View>
              </LinearGradient>
            </Animated.View>
          )}

          {/* AI-Powered Game Modes */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>🚀 AI-Powered Adventures</Text>
            
            <View style={styles.gameModeContainer}>
              <Animated.View style={[styles.gameModeWrapper, { transform: [{ translateY: slideAnim }] }]}>
                <TouchableOpacity 
                  style={styles.futuristicGameCard}
                  onPress={() => handleGameMode('racing')}
                >
                  <LinearGradient
                    colors={['#ff006e', '#8338ec', '#3a86ff']}
                    style={styles.cardGradient}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={styles.gameModeEmoji}>🏁</Text>
                      <View style={styles.aiTag}>
                        <Text style={styles.aiTagText}>AI RACING</Text>
                      </View>
                    </View>
                    <Text style={styles.futuristicTitle}>Quantum Racing</Text>
                    <Text style={styles.futuristicDescription}>
                      Neural-enhanced vehicles with AI opponents!
                    </Text>
                    <View style={styles.cardFooter}>
                      <View style={styles.techIndicator}>
                        <Text style={styles.techText}>⚡ Real-time AI</Text>
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              <Animated.View style={[styles.gameModeWrapper, { transform: [{ translateY: slideAnim }] }]}>
                <TouchableOpacity 
                  style={styles.futuristicGameCard}
                  onPress={() => handleGameMode('battlefield')}
                >
                  <LinearGradient
                    colors={['#06ffa5', '#00d4aa', '#4cc9f0']}
                    style={styles.cardGradient}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={styles.gameModeEmoji}>⚔️</Text>
                      <View style={styles.aiTag}>
                        <Text style={styles.aiTagText}>TACTICAL AI</Text>
                      </View>
                    </View>
                    <Text style={styles.futuristicTitle}>Neural Warfare</Text>
                    <Text style={styles.futuristicDescription}>
                      Strategic AI battlefields with adaptive enemies!
                    </Text>
                    <View style={styles.cardFooter}>
                      <View style={styles.techIndicator}>
                        <Text style={styles.techText}>🧠 Strategic AI</Text>
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              <Animated.View style={[styles.gameModeWrapper, { transform: [{ translateY: slideAnim }] }]}>
                <TouchableOpacity 
                  style={styles.futuristicGameCard}
                  onPress={() => handleGameMode('adventure')}
                >
                  <LinearGradient
                    colors={['#ffd60a', '#ffbe0b', '#fb8500']}
                    style={styles.cardGradient}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={styles.gameModeEmoji}>🗺️</Text>
                      <View style={styles.aiTag}>
                        <Text style={styles.aiTagText}>STORY AI</Text>
                      </View>
                    </View>
                    <Text style={styles.futuristicTitle}>AI Storyteller</Text>
                    <Text style={styles.futuristicDescription}>
                      Infinite adventures with AI-generated stories!
                    </Text>
                    <View style={styles.cardFooter}>
                      <View style={styles.techIndicator}>
                        <Text style={styles.techText}>✨ Creative AI</Text>
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </View>

          {/* Neural Command Center */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>🛸 Neural Command Center</Text>
            
            <View style={styles.commandGrid}>
              <TouchableOpacity 
                style={styles.commandButton}
                onPress={() => router.push('/builder')}
              >
                <LinearGradient
                  colors={['rgba(255, 0, 110, 0.2)', 'rgba(0, 255, 255, 0.2)']}
                  style={styles.commandGradient}
                >
                  <Text style={styles.commandEmoji}>🏗️</Text>
                  <Text style={styles.commandText}>Neural Builder</Text>
                  <Text style={styles.commandSubtext}>AI-Assisted Creation</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.commandButton}
                onPress={() => router.push('/templates')}
              >
                <LinearGradient
                  colors={['rgba(6, 255, 165, 0.2)', 'rgba(76, 201, 240, 0.2)']}
                  style={styles.commandGradient}
                >
                  <Text style={styles.commandEmoji}>📋</Text>
                  <Text style={styles.commandText}>AI Templates</Text>
                  <Text style={styles.commandSubtext}>Smart Blueprints</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.commandButton}
                onPress={() => router.push('/character')}
              >
                <LinearGradient
                  colors={['rgba(255, 214, 10, 0.2)', 'rgba(251, 133, 0, 0.2)']}
                  style={styles.commandGradient}
                >
                  <Text style={styles.commandEmoji}>👤</Text>
                  <Text style={styles.commandText}>Avatar Lab</Text>
                  <Text style={styles.commandSubtext}>Neural Customization</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.commandButton}
                onPress={() => router.push('/gallery')}
              >
                <LinearGradient
                  colors={['rgba(131, 56, 236, 0.2)', 'rgba(58, 134, 255, 0.2)']}
                  style={styles.commandGradient}
                >
                  <Text style={styles.commandEmoji}>🎨</Text>
                  <Text style={styles.commandText}>Quantum Gallery</Text>
                  <Text style={styles.commandSubtext}>Your Creations</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* AI Tips for New Users */}
          {isGuest && (
            <Animated.View style={[styles.aiTipContainer, { opacity: glowAnim }]}>
              <LinearGradient
                colors={['rgba(0, 255, 255, 0.15)', 'rgba(255, 0, 110, 0.15)']}
                style={styles.tipGradient}
              >
                <View style={styles.tipHeader}>
                  <Text style={styles.tipIcon}>🤖</Text>
                  <Text style={styles.tipTitle}>AI Assistant</Text>
                </View>
                <Text style={styles.tipText}>
                  Create an account to unlock full AI capabilities, save your neural creations, 
                  and access advanced learning algorithms!
                </Text>
                <TouchableOpacity 
                  style={styles.neuralSignupButton}
                  onPress={() => router.push('/auth')}
                >
                  <LinearGradient
                    colors={['#ff006e', '#8338ec']}
                    style={styles.signupGradient}
                  >
                    <Text style={styles.signupButtonText}>🚀 Initialize Neural Account</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </Animated.View>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#667eea',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  subText: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  profileButtonText: {
    fontSize: 20,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  logoutButtonText: {
    fontSize: 18,
    color: '#fff',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 24,
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 24,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
    marginTop: 4,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 16,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  gameModeContainer: {
    gap: 16,
  },
  gameModeCard: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  gameModeEmoji: {
    fontSize: 32,
    marginBottom: 8,
  },
  gameModeTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  gameModeDescription: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    lineHeight: 20,
  },
  quickActionContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    width: (width - 64) / 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActionEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  tipContainer: {
    backgroundColor: 'rgba(255, 230, 102, 0.9)',
    marginHorizontal: 24,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  tipTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    marginBottom: 12,
  },
  tipButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  tipButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});