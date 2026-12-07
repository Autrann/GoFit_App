import React, { useEffect, useRef, useState, ReactNode } from 'react';
import {
  View,
  Modal,
  TouchableWithoutFeedback,
  Animated,
  PanResponder,
  StyleSheet,
  Dimensions,
  Keyboard,
  Platform,
  DimensionValue,
  useWindowDimensions,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

const { height: INITIAL_SCREEN_HEIGHT } = Dimensions.get('window');

interface GoFitBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  height?: DimensionValue;
  maxHeight?: DimensionValue;
  backgroundColor?: string;
  noPadding?: boolean;
}

export default function GoFitBottomSheet({
  visible,
  onClose,
  children,
  height,
  maxHeight = '92%',
  backgroundColor,
  noPadding = false,
}: GoFitBottomSheetProps) {
  const { colors: k } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const translateY = useRef(new Animated.Value(INITIAL_SCREEN_HEIGHT)).current;
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (visible) {
      translateY.setValue(windowHeight);
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 24,
        stiffness: 220,
      }).start();
    } else {
      setKeyboardHeight(0);
    }
  }, [visible, windowHeight, translateY]);

  useEffect(() => {
    if (!visible) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const animateClose = () => {
    Keyboard.dismiss();
    Animated.timing(translateY, {
      toValue: windowHeight,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose();
    });
  };

  // Gestor táctil en la barra superior para arrastrar hacia abajo y cerrar
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 4,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 90 || gestureState.vy > 0.65) {
          animateClose();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 20,
            stiffness: 200,
          }).start();
        }
      },
    })
  ).current;

  const effectiveMaxHeight: DimensionValue =
    keyboardHeight > 0 ? Math.max(240, windowHeight - keyboardHeight - 40) : maxHeight;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
      onRequestClose={animateClose}
    >
      <View style={[styles.overlay, { paddingBottom: keyboardHeight }]}>
        {/* Presionar fuera del modal lo cierra */}
        <TouchableWithoutFeedback onPress={animateClose}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: backgroundColor || k.surfaceHigh,
              maxHeight: effectiveMaxHeight,
              ...(height && keyboardHeight === 0 ? { height } : {}),
              paddingHorizontal: noPadding ? 0 : 20,
              paddingBottom: noPadding ? 0 : 34,
              transform: [{ translateY }],
            },
          ]}
        >
          {/* Zona de agarre superior para deslizar hacia abajo */}
          <View {...panResponder.panHandlers} style={styles.dragZone}>
            <View style={[styles.dragHandle, { backgroundColor: k.outline }]} />
          </View>

          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheetContainer: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    width: '100%',
  },
  dragZone: {
    width: '100%',
    paddingTop: 12,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
  },
});
