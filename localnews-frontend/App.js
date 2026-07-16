import React, { useState, useEffect, useRef } from 'react';
import { 
  StyleSheet, Text, View, FlatList, Dimensions, 
  ImageBackground, TouchableOpacity, 
  Modal, TextInput, Alert, ScrollView, Image, ActivityIndicator, Platform, Switch, Animated, Pressable
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';

const { width, height } = Dimensions.get('window');
const getBackendHost = () => {
  // Expo SDK 54: use expoConfig?.hostUri, fallback to manifest, fallback to env, fallback to default
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
  const manifestHost = hostUri?.split(':')[0];
  
  if (Platform.OS === 'android') {
    if (!manifestHost || manifestHost === 'localhost') {
      return '10.0.2.2';
    }
    return manifestHost;
  }
  return manifestHost ?? 'localhost';
};
const BACKEND_URL = `http://${getBackendHost()}:8082/api/v1/news`;
const CATEGORIES = [
  'Politics and Government',
  'Sports',
  'Entertainment',
  'Business',
  'Health',
  'Science',
];

export default function App() {
  const [newsData, setNewsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [showAuthorDetails, setShowAuthorDetails] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorDetails, setAuthorDetails] = useState('');
  const [topicCategory, setTopicCategory] = useState(CATEGORIES[0]);
  const [language, setLanguage] = useState('TELUGU');
  const [selectedImage, setSelectedImage] = useState(null);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const [editingNewsId, setEditingNewsId] = useState(null);
  const [isPublisherMode, setIsPublisherMode] = useState(false);
  const [isPublisherAuthenticated, setIsPublisherAuthenticated] = useState(false);
  const [loginModalVisible, setLoginModalVisible] = useState(false);
  const [publisherUsername, setPublisherUsername] = useState('');
  const [publisherPassword, setPublisherPassword] = useState('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState(null);
  const [filterOnly, setFilterOnly] = useState(false);
  const listRef = useRef(null);
  const menuAnim = useRef(new Animated.Value(-320)).current;

  // Persisted settings keys
  const STORAGE_KEYS = {
    category: '@selected_category',
    filterOnly: '@filter_only'
  };

  useEffect(() => { fetchNews(); }, []);

  const getOrderedNews = () => {
    if (!selectedCategoryFilter) return newsData;
    const first = newsData.filter(n => (n.categoryName || 'General') === selectedCategoryFilter);
    if (filterOnly) return first;
    const rest = newsData.filter(n => (n.categoryName || 'General') !== selectedCategoryFilter);
    return [...first, ...rest];
  };

  useEffect(() => {
    Animated.timing(menuAnim, {
      toValue: menuVisible ? 0 : -320,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [menuVisible, menuAnim]);

  // Load persisted settings
  useEffect(() => {
    (async () => {
      try {
        const cat = await AsyncStorage.getItem(STORAGE_KEYS.category);
        const fo = await AsyncStorage.getItem(STORAGE_KEYS.filterOnly);
        if (cat) setSelectedCategoryFilter(cat);
        if (fo !== null) setFilterOnly(fo === '1');
      } catch (e) {
        console.warn('Failed to load settings', e);
      }
    })();
  }, []);

  // Save settings when changed
  useEffect(() => {
    (async () => {
      try {
        if (selectedCategoryFilter) await AsyncStorage.setItem(STORAGE_KEYS.category, selectedCategoryFilter);
        else await AsyncStorage.removeItem(STORAGE_KEYS.category);
        await AsyncStorage.setItem(STORAGE_KEYS.filterOnly, filterOnly ? '1' : '0');
      } catch (e) {
        console.warn('Failed to save settings', e);
      }
    })();
  }, [selectedCategoryFilter, filterOnly]);

  const fetchNews = async () => {
    try {
      const response = await fetch(BACKEND_URL);
      const data = await response.json();
      setNewsData(data);
    } catch (e) { Alert.alert("Error", "Could not fetch feed"); }
    finally { setLoading(false); }
  };

  const requestMediaLibraryPermissions = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert("Permission required", "Please allow access to your photo library to upload images.");
      return false;
    }
    return true;
  };

  const handleSelectImage = async () => {
    const permissionGranted = await requestMediaLibraryPermissions();
    if (!permissionGranted) return;

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });

    console.log('ImagePicker result', res);
    if (!res.canceled && res.assets?.length > 0) {
      setSelectedImage(res.assets[0].uri);
    }
  };

  const handlePublisherModeRequest = () => {
    if (isPublisherAuthenticated) {
      setIsPublisherMode(true);
      return;
    }
    setLoginModalVisible(true);
  };

  const handlePublisherLogin = () => {
    if (publisherUsername === 'AuthorRaj' && publisherPassword === 'Raj@6174') {
      setIsPublisherAuthenticated(true);
      setIsPublisherMode(true);
      setLoginModalVisible(false);
      setPublisherPassword('');
      return;
    }

    Alert.alert('Login Failed', 'Incorrect username or password.');
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setAuthorName('');
    setAuthorDetails('');
    setTopicCategory(CATEGORIES[0]);
    setLanguage('TELUGU');
    setSelectedImage(null);
    setExistingImageUrl(null);
    setEditingNewsId(null);
  };

  const handleReaderMode = () => {
    setIsPublisherMode(false);
    setIsPublisherAuthenticated(false);
    setLoginModalVisible(false);
    resetForm();
  };

  const openNewIncidentModal = () => {
    resetForm();
    setUploadModalVisible(true);
  };

  const openEditModal = (news) => {
    setDetailModalVisible(false);
    setEditingNewsId(news.id);
    setTitle(news.title || '');
    setDescription(news.description || '');
    setAuthorName(news.authorName || '');
    setAuthorDetails(news.authorDetails || '');
    setTopicCategory(news.categoryName || CATEGORIES[0]);
    setLanguage(news.language || 'TELUGU');
    setExistingImageUrl(news.imageUrl || null);
    setSelectedImage(null);
    setUploadModalVisible(true);
  };

  const handleDeleteNews = (newsId) => {
    Alert.alert('Confirm Delete', 'Delete this news article?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const response = await fetch(`${BACKEND_URL}/${newsId}`, {
              method: 'DELETE',
            });
            if (response.ok) {
              Alert.alert('Deleted', 'News article deleted successfully.');
              setDetailModalVisible(false);
              fetchNews();
            } else {
              const err = await response.text();
              Alert.alert('Delete Failed', err);
            }
          } catch (e) {
            Alert.alert('Network Error', e.message || 'Could not delete news');
          }
        },
      },
    ]);
  };

  const handleSubmitIncident = async () => {
    if (!title || !description) {
      Alert.alert('Validation Error', 'Please fill in title and description.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('authorName', authorName);
    formData.append('authorDetails', authorDetails);
    formData.append('categoryName', topicCategory);
    formData.append('language', language);

    if (selectedImage) {
      let uri = selectedImage;
      if (Platform.OS === 'ios' && uri.startsWith('file://')) {
        uri = uri.substring(7);
      }

      const cleanedUri = uri.split('?')[0];
      const fileName = cleanedUri.split('/').pop() || 'upload.jpg';
      const fileType = fileName.split('.').pop() || 'jpg';
      const mimeType = `image/${fileType === 'jpg' ? 'jpeg' : fileType}`;

      formData.append('imageFile', {
        uri,
        name: fileName,
        type: mimeType,
      });
    }

    try {
      const url = editingNewsId ? `${BACKEND_URL}/${editingNewsId}` : `${BACKEND_URL}/upload`;
      const response = await fetch(url, {
        method: editingNewsId ? 'PUT' : 'POST',
        body: formData,
      });

      if (response.ok) {
        Alert.alert('Success', editingNewsId ? 'News article updated!' : 'Incident published!');
        setUploadModalVisible(false);
        resetForm();
        fetchNews();
      } else {
        const err = await response.text();
        Alert.alert('Server Error', `Status ${response.status}: ${err}`);
      }
    } catch (e) {
      Alert.alert('Network Error', e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const renderNewsCard = ({ item }) => (
    <TouchableOpacity 
      style={styles.cardContainer} 
      onPress={() => { setSelectedPost(item); setDetailModalVisible(true); }}
    >
      <ImageBackground 
        source={{ uri: item.imageUrl || 'https://via.placeholder.com/400x800' }} 
        style={styles.fullScreenImage}
      >
        <View style={styles.overlay}>
          <Text style={styles.badge}>{item.categoryName || 'General'}</Text>
          <Text style={styles.titleText}>{item.title || 'Untitled'}</Text>
        </View>
      </ImageBackground>
    </TouchableOpacity>
  );

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <TouchableOpacity style={styles.menuButton} onPress={() => setMenuVisible(true)}>
          <View style={styles.hamburgerLine} />
          <View style={styles.hamburgerLine} />
          <View style={styles.hamburgerLine} />
        </TouchableOpacity>

        <View style={styles.modeSwitcher}>
          <TouchableOpacity
            style={[styles.modeButton, !isPublisherMode && styles.modeButtonActive]}
            onPress={handleReaderMode}
          >
            <Text style={[styles.modeButtonText, !isPublisherMode && styles.modeButtonTextActive]}>Reader</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, isPublisherMode && styles.modeButtonActive]}
            onPress={handlePublisherModeRequest}
          >
            <Text style={[styles.modeButtonText, isPublisherMode && styles.modeButtonTextActive]}>Publisher</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.modeMessage}>
          <Text style={styles.modeMessageText}>
            {isPublisherMode
              ? 'Publisher interface: publish news via Report Incident.'
              : 'Reader interface: browse the latest news.'}
          </Text>
        </View>
        <FlatList 
          ref={listRef}
          data={getOrderedNews()} 
          renderItem={renderNewsCard} 
          pagingEnabled 
          keyExtractor={(item, index) => (item?.id ? item.id.toString() : index.toString())}
          ListEmptyComponent={<Text style={{textAlign:'center', marginTop:100}}>No news found.</Text>}
        />

        <Modal visible={menuVisible} transparent animationType="none">
          <Pressable style={styles.menuBackdrop} onPress={() => setMenuVisible(false)}>
            <Animated.View style={[styles.drawer, { transform: [{ translateX: menuAnim }] }] }>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>Menu</Text>
                <TouchableOpacity onPress={() => setMenuVisible(false)}>
                  <Text style={{fontSize:18}}>✕</Text>
                </TouchableOpacity>
              </View>

              <Pressable style={styles.drawerItem} onPress={() => { setMenuVisible(false); handleReaderMode(); setSelectedCategoryFilter(null); }}>
                <MaterialIcons name="article" size={20} color="#333" style={styles.drawerIcon} />
                <Text style={styles.drawerItemText}>Reader</Text>
              </Pressable>

              <Pressable style={styles.drawerItem} onPress={() => { setMenuVisible(false); handlePublisherModeRequest(); }}>
                <MaterialIcons name="edit" size={20} color="#333" style={styles.drawerIcon} />
                <Text style={styles.drawerItemText}>Publisher</Text>
              </Pressable>

              <View style={styles.drawerDivider} />

              <View style={{paddingHorizontal:8}}>
                <View style={{flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
                  <Text style={{fontWeight:'600'}}>Categories</Text>
                  <View style={{flexDirection:'row', alignItems:'center'}}>
                    <Text style={{marginRight:8}}>Filter only</Text>
                    <Switch value={filterOnly} onValueChange={v => setFilterOnly(v)} />
                  </View>
                </View>
                <ScrollView style={{maxHeight:260}}>
                  <Pressable style={[styles.drawerItem, !selectedCategoryFilter && styles.menuItemSelected]} onPress={() => { setSelectedCategoryFilter(null); setMenuVisible(false); setTimeout(()=> listRef.current?.scrollToOffset?.({ offset: 0, animated: true }), 180); }}>
                    <MaterialIcons name="list" size={20} color="#333" style={styles.drawerIcon} />
                    <Text style={styles.drawerItemText}>All</Text>
                  </Pressable>
                  {CATEGORIES.map(cat => (
                    <Pressable key={cat} style={[styles.drawerItem, selectedCategoryFilter === cat && styles.menuItemSelected]} onPress={() => { setSelectedCategoryFilter(cat); setMenuVisible(false); setTimeout(()=> listRef.current?.scrollToOffset?.({ offset: 0, animated: true }), 180); }}>
                      <MaterialIcons name="label" size={20} color="#333" style={styles.drawerIcon} />
                      <Text style={styles.drawerItemText}>{cat}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </Animated.View>
          </Pressable>
        </Modal>
        
        {isPublisherMode && (
          <TouchableOpacity style={styles.fab} onPress={openNewIncidentModal}>
            <Text style={{color:'#fff', fontSize:24}}>+</Text>
          </TouchableOpacity>
        )}

        <Modal visible={detailModalVisible} animationType="slide">
          <SafeAreaView style={styles.container}>
            <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setDetailModalVisible(false)}>
              <Text style={{fontWeight: 'bold', padding: 15}}>✕ Close</Text>
            </TouchableOpacity>
            <Image source={{ uri: selectedPost?.imageUrl }} style={{ height: 300, width: '100%' }} />
            {isPublisherMode && selectedPost?.id && (
              <View style={styles.publisherActionRow}>
                <TouchableOpacity style={styles.editBtn} onPress={() => openEditModal(selectedPost)}>
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteNews(selectedPost.id)}>
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
            <View style={{ padding: 20 }}>
              <Text style={styles.categoryBadge}>{selectedPost?.categoryName}</Text>
              <Text style={styles.modalTitleText}>{selectedPost?.title}</Text>
              <View style={styles.authorSection}>
                <View style={styles.authorRow}>
                  <Text>✍️ Reporter: {selectedPost?.authorName}</Text>
                  <TouchableOpacity style={styles.toggleBtn} onPress={() => setShowAuthorDetails(!showAuthorDetails)}>
                    <Text style={{color: '#fff'}}>{showAuthorDetails ? "Hide" : "Show"}</Text>
                  </TouchableOpacity>
                </View>
                {showAuthorDetails && <Text style={{marginTop:10}}>{selectedPost?.authorDetails}</Text>}
              </View>
              <Text style={styles.descriptionText}>{selectedPost?.description}</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={loginModalVisible} animationType="slide" transparent>
        <View style={styles.loginOverlay}>
          <View style={styles.loginContainer}>
            <Text style={styles.header}>Publisher Login</Text>
            <TextInput
              placeholder="Username"
              style={styles.input}
              value={publisherUsername}
              onChangeText={setPublisherUsername}
              autoCapitalize="none"
            />
            <TextInput
              placeholder="Password"
              style={styles.input}
              value={publisherPassword}
              onChangeText={setPublisherPassword}
              secureTextEntry
            />
            <TouchableOpacity style={styles.submitBtn} onPress={handlePublisherLogin}>
              <Text style={{color:'#fff', fontWeight:'bold'}}>LOGIN</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setLoginModalVisible(false)}>
              <Text style={{color:'#007AFF'}}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={uploadModalVisible} animationType="slide">
        <ScrollView style={styles.modalContent}>
          <Text style={styles.header}>{editingNewsId ? 'Edit News Article' : 'Publish New Incident'}</Text>
          <TextInput placeholder="Title" style={styles.input} value={title} onChangeText={setTitle} />
          <TextInput placeholder="Author" style={styles.input} value={authorName} onChangeText={setAuthorName} />
          <TextInput placeholder="Bio" style={styles.input} value={authorDetails} onChangeText={setAuthorDetails} />
          <TextInput placeholder="Description" style={[styles.input, {height: 100}]} multiline value={description} onChangeText={setDescription} />

          <Text style={styles.label}>Select Category</Text>
          <ScrollView horizontal contentContainerStyle={styles.categoryScroll} showsHorizontalScrollIndicator={false}>
            {CATEGORIES.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  topicCategory === category && styles.categoryButtonSelected,
                ]}
                onPress={() => setTopicCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    topicCategory === category && styles.categoryButtonTextSelected,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.uploadBtn} onPress={handleSelectImage}>
            <Text>{selectedImage ? "✅ New Image Selected" : existingImageUrl ? "📷 Keep Existing Image" : "Upload Image"}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmitIncident} disabled={uploading}>
            {uploading ? <ActivityIndicator color="#fff" /> : <Text style={{color:'#fff', fontWeight:'bold'}}>{editingNewsId ? 'UPDATE NEWS' : 'SUBMIT DATA NODE'}</Text>}
          </TouchableOpacity>
          
          <TouchableOpacity onPress={() => setUploadModalVisible(false)}><Text style={{textAlign:'center', marginTop:15}}>Cancel</Text></TouchableOpacity>
        </ScrollView>
      </Modal>
    </SafeAreaView>
  </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  cardContainer: { width, height },
  fullScreenImage: { width: '100%', height: '100%' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', padding: 30, justifyContent: 'center' },
  badge: { color: '#fff', backgroundColor: '#007AFF', padding: 5, alignSelf: 'flex-start', marginBottom: 10 },
  titleText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 50, right: 30, backgroundColor: '#007AFF', width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  modalContent: { flex: 1, padding: 20 },
  input: { backgroundColor: '#f0f0f0', padding: 15, marginBottom: 10, borderRadius: 8 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  submitBtn: { backgroundColor: '#007AFF', padding: 20, alignItems: 'center', borderRadius: 8 },
  uploadBtn: { padding: 15, backgroundColor: '#eee', marginBottom: 10, alignItems: 'center', borderRadius: 8 },
  categoryBadge: { color: '#007AFF', fontWeight: 'bold' },
  modalTitleText: { fontSize: 24, fontWeight: 'bold', marginVertical: 10 },
  authorSection: { backgroundColor: '#f9f9f9', padding: 15, borderRadius: 8 },
  authorRow: { flexDirection: 'row', justifyContent: 'space-between' },
  toggleBtn: { backgroundColor: '#007AFF', padding: 5, borderRadius: 5 },
  descriptionText: { fontSize: 16, marginTop: 15 },
  publisherActionRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  modeSwitcher: { flexDirection: 'row', justifyContent: 'center', padding: 16, backgroundColor: '#f7f7f7' },
  modeButton: { paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#e0e0e0', marginHorizontal: 8 },
  modeButtonActive: { backgroundColor: '#007AFF' },
  modeButtonText: { color: '#333', fontWeight: '600' },
  modeButtonTextActive: { color: '#fff' },
  modeMessage: { paddingHorizontal: 20, paddingBottom: 12 },
  modeMessageText: { textAlign: 'center', color: '#555' },
  label: { marginTop: 12, marginBottom: 8, fontWeight: '600', color: '#333' },
  categoryScroll: { paddingBottom: 10 },
  categoryButton: { paddingVertical: 10, paddingHorizontal: 16, backgroundColor: '#eee', borderRadius: 20, marginRight: 10 },
  categoryButtonSelected: { backgroundColor: '#007AFF' },
  categoryButtonText: { color: '#333' },
  categoryButtonTextSelected: { color: '#fff', fontWeight: 'bold' },
  loginOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  loginContainer: { width: '85%', backgroundColor: '#fff', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, elevation: 8 },
  cancelBtn: { marginTop: 15, alignItems: 'center' },
  menuButton: { position: 'absolute', top: 12, left: 12, width: 44, height: 44, justifyContent: 'center', alignItems: 'center', zIndex: 20 },
  hamburgerLine: { width: 22, height: 3, backgroundColor: '#333', marginVertical: 2, borderRadius: 2 },
  menuBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-start' },
  menuModal: { backgroundColor: '#fff', padding: 14, marginTop: 50, marginLeft: 12, marginRight: 12, borderRadius: 8, shadowColor: '#000', shadowOpacity: 0.12, elevation: 6 },
  menuItem: { paddingVertical: 10 },
  menuItemSelected: { backgroundColor: '#f0f8ff', borderRadius: 6 },
  drawer: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 280, backgroundColor: '#fff', paddingTop: 28, paddingBottom: 20, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 12 },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8 },
  drawerTitle: { fontSize: 18, fontWeight: '700' },
  drawerItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12 },
  drawerIcon: { width: 36, textAlign: 'center', marginRight: 8 },
  drawerItemText: { fontSize: 16 },
  drawerDivider: { height: 1, backgroundColor: '#eee', marginVertical: 10 },
});