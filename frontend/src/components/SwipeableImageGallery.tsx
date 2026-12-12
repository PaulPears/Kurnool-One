import React, { useRef, useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  FlatList,
  Dimensions,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SwipeableImageGalleryProps {
  visible: boolean;
  photos: string[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

export default function SwipeableImageGallery({
  visible,
  photos,
  initialIndex = 0,
  title,
  onClose,
}: SwipeableImageGalleryProps) {
  const insets = useSafeAreaInsets();
  const uniquePhotos = Array.from(new Set(photos.filter((u) => typeof u === 'string' && u.trim().length > 0)));
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!visible) return;
    const safeIdx = Math.max(0, Math.min(initialIndex, uniquePhotos.length - 1));
    setCurrentIndex(safeIdx);
    const timer = setTimeout(() => {
      flatListRef.current?.scrollToIndex({ index: safeIdx, animated: false });
    }, 50);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, uniquePhotos.length]);

  if (!visible || uniquePhotos.length === 0) return null;

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, StatusBar.currentHeight || 0) + 10 }]}>
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {currentIndex + 1} / {uniquePhotos.length}
            </Text>
          </View>
          {title ? (
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.8}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Horizontal Swipeable FlatList */}
        <FlatList
          ref={flatListRef}
          data={uniquePhotos}
          keyExtractor={(item, idx) => `${idx}-${item}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            if (idx >= 0 && idx < uniquePhotos.length) {
              setCurrentIndex(idx);
            }
          }}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <Image source={{ uri: item }} style={styles.fullImage} resizeMode="contain" />
            </View>
          )}
        />

        {/* Swipe Hint */}
        {uniquePhotos.length > 1 && (
          <View style={[styles.bottomHint, { paddingBottom: Math.max(insets.bottom, 20) + 6 }]}>
            <Text style={styles.hintText}>Swipe left or right to view all photos</Text>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.96)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 44,
    paddingBottom: 14,
    gap: 10,
  },
  counterBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  titleText: {
    flex: 1,
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - 170,
  },
  bottomHint: {
    alignItems: 'center',
    paddingBottom: 26,
  },
  hintText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
});
