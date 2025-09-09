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

interface Template {
  id: string;
  name: string;
  description: string;
  game_mode: string;
  difficulty: string;
  thumbnail_base64: string;
  instructions: string[];
  is_featured: boolean;
}

export default function TemplatesScreen() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [user, setUser] = useState(null);

  const filters = [
    { id: 'all', name: 'All', emoji: '📋' },
    { id: 'racing', name: 'Racing', emoji: '🏁' },
    { id: 'battlefield', name: 'Battlefield', emoji: '⚔️' },
    { id: 'adventure', name: 'Adventure', emoji: '🗺️' },
    { id: 'featured', name: 'Featured', emoji: '⭐' }
  ];

  const difficultyColors = {
    easy: '#4ECDC4',
    medium: '#FFE066', 
    hard: '#FF6B6B'
  };

  useEffect(() => {
    loadUserData();
    loadTemplates();
  }, []);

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

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/templates`);
      if (response.ok) {
        const templatesData = await response.json();
        setTemplates(templatesData);
      }
    } catch (error) {
      console.error('Error loading templates:', error);
      Alert.alert('Error', 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const filterTemplates = () => {
    if (selectedFilter === 'all') {
      return templates;
    } else if (selectedFilter === 'featured') {
      return templates.filter(template => template.is_featured);
    } else {
      return templates.filter(template => template.game_mode === selectedFilter);
    }
  };

  const handleTemplateSelect = (template: Template) => {
    Alert.alert(
      template.name,
      template.description,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'View Instructions', onPress: () => showInstructions(template) },
        { text: 'Use Template', onPress: () => useTemplate(template) }
      ]
    );
  };

  const showInstructions = (template: Template) => {
    const instructionsText = template.instructions.map((instruction, index) => 
      `${index + 1}. ${instruction}`
    ).join('\n\n');

    Alert.alert(
      `${template.name} - Instructions`,
      instructionsText,
      [
        { text: 'Back', style: 'cancel' },
        { text: 'Use Template', onPress: () => useTemplate(template) }
      ]
    );
  };

  const useTemplate = (template: Template) => {
    router.push({
      pathname: '/game-setup',
      params: { 
        mode: template.game_mode,
        templateId: template.id,
        templateName: template.name
      }
    });
  };

  const renderTemplate = (template: Template) => (
    <TouchableOpacity
      key={template.id}
      style={styles.templateCard}
      onPress={() => handleTemplateSelect(template)}
    >
      {/* Template Image Placeholder */}
      <View style={styles.templateImageContainer}>
        <Text style={styles.templateImagePlaceholder}>
          {template.game_mode === 'racing' ? '🏎️' :
           template.game_mode === 'battlefield' ? '🏰' : '🗺️'}
        </Text>
        {template.is_featured && (
          <View style={styles.featuredBadge}>
            <Text style={styles.featuredText}>⭐</Text>
          </View>
        )}
      </View>

      {/* Template Info */}
      <View style={styles.templateInfo}>
        <Text style={styles.templateName}>{template.name}</Text>
        <Text style={styles.templateDescription} numberOfLines={2}>
          {template.description}
        </Text>
        
        <View style={styles.templateMeta}>
          <View style={styles.gameModeTag}>
            <Text style={styles.gameModeText}>
              {template.game_mode === 'racing' ? '🏁 Racing' :
               template.game_mode === 'battlefield' ? '⚔️ Battle' : '🗺️ Adventure'}
            </Text>
          </View>
          
          <View style={[
            styles.difficultyTag, 
            { backgroundColor: difficultyColors[template.difficulty] || '#4ECDC4' }
          ]}>
            <Text style={styles.difficultyText}>
              {template.difficulty.charAt(0).toUpperCase() + template.difficulty.slice(1)}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredTemplates = filterTemplates();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.gradient}>
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Templates</Text>
          <TouchableOpacity style={styles.createButton} onPress={() => router.push('/builder')}>
            <Text style={styles.createButtonText}>+ Create</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Tabs */}
        <View style={styles.filtersContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {filters.map(filter => (
              <TouchableOpacity
                key={filter.id}
                style={[
                  styles.filterTab,
                  selectedFilter === filter.id && styles.selectedFilterTab
                ]}
                onPress={() => setSelectedFilter(filter.id)}
              >
                <Text style={styles.filterEmoji}>{filter.emoji}</Text>
                <Text style={[
                  styles.filterText,
                  selectedFilter === filter.id && styles.selectedFilterText
                ]}>
                  {filter.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Templates Grid */}
        <ScrollView style={styles.templatesContainer} showsVerticalScrollIndicator={false}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Loading templates...</Text>
            </View>
          ) : filteredTemplates.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyTitle}>No Templates Found</Text>
              <Text style={styles.emptyDescription}>
                {selectedFilter === 'all' 
                  ? 'No templates available yet'
                  : `No ${selectedFilter} templates available`
                }
              </Text>
              <TouchableOpacity 
                style={styles.createTemplateButton}
                onPress={() => router.push('/builder')}
              >
                <Text style={styles.createTemplateText}>Create Your Own</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.templatesGrid}>
              {filteredTemplates.map(renderTemplate)}
            </View>
          )}
        </ScrollView>

        {/* Helper Tips */}
        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Tips</Text>
          <Text style={styles.tipsText}>
            Templates provide step-by-step instructions to create amazing builds. 
            Perfect for beginners or when you need inspiration!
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
  createButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  filtersContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 12,
  },
  selectedFilterTab: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  filterText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  selectedFilterText: {
    opacity: 1,
  },
  templatesContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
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
  createTemplateButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createTemplateText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  templatesGrid: {
    paddingBottom: 20,
  },
  templateCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  templateImageContainer: {
    height: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  templateImagePlaceholder: {
    fontSize: 48,
  },
  featuredBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FFE066',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featuredText: {
    fontSize: 12,
  },
  templateInfo: {
    padding: 16,
  },
  templateName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 6,
  },
  templateDescription: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    lineHeight: 20,
    marginBottom: 12,
  },
  templateMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gameModeTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gameModeText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  difficultyTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  difficultyText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  tipsContainer: {
    backgroundColor: 'rgba(255, 230, 102, 0.9)',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  tipsText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
});