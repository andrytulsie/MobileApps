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
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');
const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface UserBuild {
  id: string;
  name: string;
  game_mode: string;
  image_base64: string;
  likes: number;
  created_at: string;
  is_public: boolean;
}

export default function GalleryScreen() {
  const [userBuilds, setUserBuilds] = useState<UserBuild[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [selectedTab, setSelectedTab] = useState('my_builds');

  const tabs = [
    { id: 'my_builds', name: 'My Builds', emoji: '🏗️' },
    { id: 'achievements', name: 'Achievements', emoji: '🏆' },
    { id: 'progress', name: 'Progress', emoji: '📊' }
  ];

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (user) {
      loadUserBuilds();
    }
  }, [user]);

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

  const loadUserBuilds = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/builds/${user.id}`);
      if (response.ok) {
        const builds = await response.json();
        setUserBuilds(builds);
      }
    } catch (error) {
      console.error('Error loading user builds:', error);
      Alert.alert('Error', 'Failed to load your builds');
    } finally {
      setLoading(false);
    }
  };

  const handleBuildPress = (build: UserBuild) => {
    Alert.alert(
      build.name,
      `Created: ${new Date(build.created_at).toLocaleDateString()}\nGame Mode: ${build.game_mode}\nLikes: ${build.likes}`,
      [
        { text: 'Close', style: 'cancel' },
        { text: 'Edit Build', onPress: () => editBuild(build) },
        { text: 'Share', onPress: () => shareBuild(build) }
      ]
    );
  };

  const editBuild = (build: UserBuild) => {
    router.push('/builder');
  };

  const shareBuild = (build: UserBuild) => {
    Alert.alert(
      'Share Build',
      'Your build is now shared with the KidCraft community!',
      [{ text: 'OK' }]
    );
  };

  const deleteBuild = (buildId: string) => {
    Alert.alert(
      'Delete Build',
      'Are you sure you want to delete this build?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setUserBuilds(prev => prev.filter(build => build.id !== buildId));
          }
        }
      ]
    );
  };

  const renderBuildCard = (build: UserBuild) => (
    <TouchableOpacity
      key={build.id}
      style={styles.buildCard}
      onPress={() => handleBuildPress(build)}
      onLongPress={() => deleteBuild(build.id)}
    >
      <View style={styles.buildImageContainer}>
        <Text style={styles.buildImagePlaceholder}>
          {build.game_mode === 'racing' ? '🏎️' :
           build.game_mode === 'battlefield' ? '🏰' : '🗺️'}
        </Text>
        <View style={styles.buildOverlay}>
          <Text style={styles.buildGameMode}>
            {build.game_mode.charAt(0).toUpperCase() + build.game_mode.slice(1)}
          </Text>
        </View>
      </View>
      
      <View style={styles.buildInfo}>
        <Text style={styles.buildName} numberOfLines={1}>{build.name}</Text>
        <View style={styles.buildStats}>
          <Text style={styles.buildLikes}>❤️ {build.likes}</Text>
          <Text style={styles.buildDate}>
            {new Date(build.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderMyBuilds = () => (
    <View>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading your builds...</Text>
        </View>
      ) : userBuilds.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🏗️</Text>
          <Text style={styles.emptyTitle}>No Builds Yet</Text>
          <Text style={styles.emptyDescription}>
            Start creating amazing builds and they'll appear here!
          </Text>
          <TouchableOpacity 
            style={styles.createButton}
            onPress={() => router.push('/builder')}
          >
            <Text style={styles.createButtonText}>Create Your First Build</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.buildsGrid}>
          {userBuilds.map(renderBuildCard)}
        </View>
      )}
    </View>
  );

  const renderAchievements = () => {
    const achievements = [
      { id: 1, name: 'First Builder', description: 'Created your first build', earned: userBuilds.length > 0, emoji: '🏗️' },
      { id: 2, name: 'Creative Mind', description: 'Created 5 builds', earned: userBuilds.length >= 5, emoji: '🎨' },
      { id: 3, name: 'Master Builder', description: 'Created 10 builds', earned: userBuilds.length >= 10, emoji: '👑' },
      { id: 4, name: 'Racer', description: 'Won a racing game', earned: false, emoji: '🏁' },
      { id: 5, name: 'Strategist', description: 'Won a battlefield game', earned: false, emoji: '⚔️' },
      { id: 6, name: 'Explorer', description: 'Completed an adventure', earned: false, emoji: '🗺️' }
    ];

    return (
      <View style={styles.achievementsContainer}>
        {achievements.map(achievement => (
          <View
            key={achievement.id}
            style={[
              styles.achievementCard,
              achievement.earned && styles.earnedAchievement
            ]}
          >
            <Text style={styles.achievementEmoji}>{achievement.emoji}</Text>
            <View style={styles.achievementInfo}>
              <Text style={[
                styles.achievementName,
                achievement.earned && styles.earnedText
              ]}>
                {achievement.name}
              </Text>
              <Text style={[
                styles.achievementDescription,
                achievement.earned && styles.earnedText
              ]}>
                {achievement.description}
              </Text>
            </View>
            {achievement.earned && (
              <Text style={styles.achievementCheck}>✅</Text>
            )}
          </View>
        ))}
      </View>
    );
  };

  const renderProgress = () => {
    const totalBuilds = userBuilds.length;
    const buildsThisWeek = userBuilds.filter(build => {
      const buildDate = new Date(build.created_at);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return buildDate > weekAgo;
    }).length;

    const progressStats = [
      { label: 'Total Builds', value: totalBuilds, emoji: '🏗️' },
      { label: 'Builds This Week', value: buildsThisWeek, emoji: '📅' },
      { label: 'Racing Builds', value: userBuilds.filter(b => b.game_mode === 'racing').length, emoji: '🏁' },
      { label: 'Battle Builds', value: userBuilds.filter(b => b.game_mode === 'battlefield').length, emoji: '⚔️' },
      { label: 'Adventure Builds', value: userBuilds.filter(b => b.game_mode === 'adventure').length, emoji: '🗺️' },
      { label: 'Total Likes', value: userBuilds.reduce((sum, build) => sum + build.likes, 0), emoji: '❤️' }
    ];

    return (
      <View style={styles.progressContainer}>
        {progressStats.map((stat, index) => (
          <View key={index} style={styles.progressCard}>
            <Text style={styles.progressEmoji}>{stat.emoji}</Text>
            <Text style={styles.progressValue}>{stat.value}</Text>
            <Text style={styles.progressLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderTabContent = () => {
    switch (selectedTab) {
      case 'my_builds':
        return renderMyBuilds();
      case 'achievements':
        return renderAchievements();
      case 'progress':
        return renderProgress();
      default:
        return renderMyBuilds();
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
          <View style={styles.notLoggedInContainer}>
            <Text style={styles.notLoggedInEmoji}>👤</Text>
            <Text style={styles.notLoggedInTitle}>Login Required</Text>
            <Text style={styles.notLoggedInDescription}>
              Please log in to view your gallery and track your progress.
            </Text>
            <TouchableOpacity 
              style={styles.loginButton}
              onPress={() => router.push('/auth')}
            >
              <Text style={styles.loginButtonText}>Login</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Gallery</Text>
          <TouchableOpacity style={styles.newBuildButton} onPress={() => router.push('/builder')}>
            <Text style={styles.newBuildButtonText}>+ New</Text>
          </TouchableOpacity>
        </View>

        {/* User Info */}
        <View style={styles.userInfoContainer}>
          <Text style={styles.welcomeText}>Hey, {user.username}! 👋</Text>
          <Text style={styles.userLevel}>Level {user.level || 1} • {user.experience_points || 0} XP</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {tabs.map(tab => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  selectedTab === tab.id && styles.selectedTab
                ]}
                onPress={() => setSelectedTab(tab.id)}
              >
                <Text style={styles.tabEmoji}>{tab.emoji}</Text>
                <Text style={[
                  styles.tabText,
                  selectedTab === tab.id && styles.selectedTabText
                ]}>
                  {tab.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Content */}
        <ScrollView style={styles.contentContainer} showsVerticalScrollIndicator={false}>
          {renderTabContent()}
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
  newBuildButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  newBuildButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  userInfoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  userLevel: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  tabsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 12,
  },
  selectedTab: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  tabEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  tabText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  selectedTabText: {
    opacity: 1,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  createButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buildsGrid: {
    paddingBottom: 20,
  },
  buildCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  buildImageContainer: {
    height: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  buildImagePlaceholder: {
    fontSize: 48,
  },
  buildOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  buildGameMode: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  buildInfo: {
    padding: 12,
  },
  buildName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
  },
  buildStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buildLikes: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  buildDate: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.6,
  },
  achievementsContainer: {
    paddingBottom: 20,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  earnedAchievement: {
    backgroundColor: 'rgba(255, 230, 102, 0.2)',
  },
  achievementEmoji: {
    fontSize: 24,
    marginRight: 16,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    opacity: 0.6,
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.5,
  },
  earnedText: {
    opacity: 1,
  },
  achievementCheck: {
    fontSize: 20,
  },
  progressContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 20,
  },
  progressCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    width: (width - 60) / 2,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  progressEmoji: {
    fontSize: 24,
    marginBottom: 8,
  },
  progressValue: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
  },
  notLoggedInContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  notLoggedInEmoji: {
    fontSize: 64,
    marginBottom: 20,
  },
  notLoggedInTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
  },
  notLoggedInDescription: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.8,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  loginButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});