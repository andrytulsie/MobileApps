import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  SafeAreaView,
  Dimensions,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const [isLoading, setIsLoading] = useState(true);
  const [userToken, setUserToken] = useState<string | null>(null);

  useEffect(() => {
    checkUserAuth();
  }, []);

  const checkUserAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('user_token');
      setUserToken(token);
    } catch (error) {
      console.log('Error checking auth:', error);
    }
    setIsLoading(false);
  };

  const handleGetStarted = () => {
    router.push('/auth');
  };

  const handlePlayAsGuest = () => {
    router.push('/home');
  };

  const handleLogin = () => {
    router.push('/home');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading KidCraft World...</Text>
      </View>
    );
  }

  if (userToken) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <ImageBackground
          source={{ uri: 'https://images.unsplash.com/photo-1689609523729-00a50c278c18' }}
          style={styles.backgroundImage}
        >
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
            style={styles.gradient}
          >
            <View style={styles.content}>
              <Text style={styles.welcomeBackText}>Welcome Back!</Text>
              <Text style={styles.heroSubtitle}>Ready for another adventure?</Text>
              
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
                  <Text style={styles.primaryButtonText}>Continue Playing</Text>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ImageBackground
        source={{ uri: 'https://images.unsplash.com/photo-1689609523729-00a50c278c18' }}
        style={styles.backgroundImage}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
          style={styles.gradient}
        >
          <View style={styles.content}>
            <View style={styles.heroSection}>
              <Text style={styles.heroTitle}>KidCraft World</Text>
              <Text style={styles.heroSubtitle}>
                Build, Create, Learn & Play!
              </Text>
              <Text style={styles.heroDescription}>
                A magical world where creativity meets learning for kids ages 5-12
              </Text>
            </View>

            <View style={styles.featureHighlights}>
              <View style={styles.featureRow}>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🏗️</Text>
                  <Text style={styles.featureText}>Build</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🎨</Text>
                  <Text style={styles.featureText}>Create</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🧠</Text>
                  <Text style={styles.featureText}>Learn</Text>
                </View>
              </View>
              <View style={styles.featureRow}>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🏁</Text>
                  <Text style={styles.featureText}>Race</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>⚔️</Text>
                  <Text style={styles.featureText}>Battle</Text>
                </View>
                <View style={styles.featureItem}>
                  <Text style={styles.featureEmoji}>🗺️</Text>
                  <Text style={styles.featureText}>Adventure</Text>
                </View>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity style={styles.primaryButton} onPress={handleGetStarted}>
                <Text style={styles.primaryButtonText}>Get Started</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.secondaryButton} onPress={handlePlayAsGuest}>
                <Text style={styles.secondaryButtonText}>Play as Guest</Text>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </ImageBackground>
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
    backgroundColor: '#4ECDC4',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },
  backgroundImage: {
    flex: 1,
    width: width,
    height: height,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  heroSection: {
    alignItems: 'center',
    marginTop: 40,
  },
  heroTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  heroSubtitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFE066',
    textAlign: 'center',
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  heroDescription: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.9,
    lineHeight: 22,
    maxWidth: 280,
  },
  welcomeBackText: {
    fontSize: 36,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  featureHighlights: {
    alignItems: 'center',
    marginVertical: 20,
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  featureItem: {
    alignItems: 'center',
    marginHorizontal: 20,
  },
  featureEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  featureText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#FF6B6B',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 25,
    marginBottom: 16,
    width: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#fff',
    width: '80%',
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});