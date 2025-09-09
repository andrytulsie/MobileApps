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
        colors={['#667eea', '#764ba2']}
        style={styles.gradient}
      >
        <ScrollView style={styles.scrollView}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.welcomeText}>
                {isGuest ? 'Welcome, Explorer!' : `Hey, ${user?.username}!`}
              </Text>
              <Text style={styles.subText}>
                {isGuest 
                  ? 'Ready to start building?' 
                  : `Level ${user?.level || 1} • ${user?.experience_points || 0} XP`
                }
              </Text>
            </View>
            
            <View style={styles.headerButtons}>
              <TouchableOpacity style={styles.profileButton} onPress={handleProfile}>
                <Text style={styles.profileButtonText}>
                  {isGuest ? '👤' : '🏆'}
                </Text>
              </TouchableOpacity>
              
              {!isGuest && (
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                  <Text style={styles.logoutButtonText}>↪</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Quick Stats (for logged in users) */}
          {!isGuest && user && (
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{user.achievements?.length || 0}</Text>
                <Text style={styles.statLabel}>Achievements</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{user.level || 1}</Text>
                <Text style={styles.statLabel}>Level</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{user.experience_points || 0}</Text>
                <Text style={styles.statLabel}>XP</Text>
              </View>
            </View>
          )}

          {/* Game Mode Selection */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Choose Your Adventure</Text>
            
            <View style={styles.gameModeContainer}>
              <TouchableOpacity 
                style={[styles.gameModeCard, { backgroundColor: '#FF6B6B' }]}
                onPress={() => handleGameMode('racing')}
              >
                <Text style={styles.gameModeEmoji}>🏁</Text>
                <Text style={styles.gameModeTitle}>Racing</Text>
                <Text style={styles.gameModeDescription}>
                  Build fast vehicles and race against friends or AI opponents!
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.gameModeCard, { backgroundColor: '#4ECDC4' }]}
                onPress={() => handleGameMode('battlefield')}
              >
                <Text style={styles.gameModeEmoji}>⚔️</Text>
                <Text style={styles.gameModeTitle}>Battlefield</Text>
                <Text style={styles.gameModeDescription}>
                  Create strategic structures and engage in friendly battles!
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.gameModeCard, { backgroundColor: '#45B7D1' }]}
                onPress={() => handleGameMode('adventure')}
              >
                <Text style={styles.gameModeEmoji}>🗺️</Text>
                <Text style={styles.gameModeTitle}>Adventure</Text>
                <Text style={styles.gameModeDescription}>
                  Explore magical worlds with AI-generated stories and quests!
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            
            <View style={styles.quickActionContainer}>
              <TouchableOpacity 
                style={styles.quickActionButton}
                onPress={() => router.push('/builder')}
              >
                <Text style={styles.quickActionEmoji}>🏗️</Text>
                <Text style={styles.quickActionText}>Free Build</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickActionButton}
                onPress={() => router.push('/templates')}
              >
                <Text style={styles.quickActionEmoji}>📋</Text>
                <Text style={styles.quickActionText}>Templates</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickActionButton}
                onPress={() => router.push('/character')}
              >
                <Text style={styles.quickActionEmoji}>👤</Text>
                <Text style={styles.quickActionText}>Character</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickActionButton}
                onPress={() => router.push('/gallery')}
              >
                <Text style={styles.quickActionEmoji}>🎨</Text>
                <Text style={styles.quickActionText}>Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Tips for New Users */}
          {isGuest && (
            <View style={styles.tipContainer}>
              <Text style={styles.tipTitle}>💡 Pro Tip</Text>
              <Text style={styles.tipText}>
                Create an account to save your awesome creations and track your progress!
              </Text>
              <TouchableOpacity 
                style={styles.tipButton}
                onPress={() => router.push('/auth')}
              >
                <Text style={styles.tipButtonText}>Create Account</Text>
              </TouchableOpacity>
            </View>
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