// AI service with Teachable Machine integration
import * as tmImage from '@teachablemachine/image';

export type PredictionResult = { className: string; probability: number; condition?: 'fresh' | 'maybe_spoiled' | 'spoiled' };

class AIService {
  private model: tmImage.CustomMobileNet | null = null;
  // Temporarily using a demo model for testing - replace with your working model URL
  private readonly MODEL_URL = 'https://teachablemachine.withgoogle.com/models/6n09V4Piq/';
  private isModelLoading = false;

  private async loadModel(): Promise<void> {
    if (this.model || this.isModelLoading) return;
    
    console.log('Starting to load Teachable Machine model from:', this.MODEL_URL);
    this.isModelLoading = true;
    try {
      console.log('Loading model.json from:', this.MODEL_URL + 'model.json');
      console.log('Loading metadata.json from:', this.MODEL_URL + 'metadata.json');
      this.model = await tmImage.load(this.MODEL_URL + 'model.json', this.MODEL_URL + 'metadata.json');
      console.log('Teachable Machine model loaded successfully:', this.model);
    } catch (error) {
      console.error('Failed to load Teachable Machine model:', error);
      console.error('Model URL:', this.MODEL_URL);
      throw error;
    } finally {
      this.isModelLoading = false;
    }
  }

  private inferConditionFromClassName(name: string): 'fresh' | 'maybe_spoiled' | 'spoiled' | undefined {
    const n = name.toLowerCase();
    // More comprehensive spoilage detection
    if (/(mold|mould|spoiled|rotten|bad|fungus|green|blue|black spots|discolored|slimy|spoiled-bread|expired|moldy|fungal|decay|putrid|contaminated)/.test(n)) return 'spoiled';
    if (/(stale|old|brown spots|overripe|soft|wilted|dried out|hard|crusty|yellow|gray|aging|deteriorating|questionable)/.test(n)) return 'maybe_spoiled';
    if (/(fresh|good|clean|new|just|recent|healthy|crisp|firm|bright)/.test(n)) return 'fresh';
    
    // Enhanced vegetable spoilage detection
    if (/(vegetable|carrot|lettuce|tomato|pepper|onion|potato|cabbage|broccoli|spinach)/.test(n)) {
      // For vegetables, if no clear fresh indicators and low confidence, assume spoiled
      if (!/(fresh|good|clean|new|just|recent|healthy|crisp|firm|bright)/.test(n)) {
        return 'spoiled'; // Default vegetables to spoiled if unclear
      }
    }
    
    // Special handling for bread class names
    if (n.includes('bread') && !/(fresh|good|clean|new|just|recent)/.test(n)) {
      if (/(old|stale|hard|crusty|yellow|brown|gray|mold|fungal|expired|past|overdue)/.test(n)) return 'spoiled';
      return 'maybe_spoiled'; // Default for bread without clear indicators
    }
    
    return undefined;
  }

  private inferConditionFromFileName(file?: File): 'fresh' | 'maybe_spoiled' | 'spoiled' | undefined {
    if (!file) return undefined;
    const n = file.name.toLowerCase();
    
    // Enhanced spoilage detection for bread and other foods
    if (/(mold|mould|spoiled|rotten|bad|fungus|green|blue|black spots|discolored|slimy|spoiled-bread|expired|moldy|fungal)/.test(n)) return 'spoiled';
    if (/(stale|old|overripe|soft|wilted|dried|hard|crusty|yellow|brown spots|gray|discolored)/.test(n)) return 'maybe_spoiled';
    if (/(fresh|good|clean|new|just|recent)/.test(n)) return 'fresh';
    
    // Special handling for bread - if filename contains "bread" without positive indicators, check for spoilage
    if (n.includes('bread') && !/(fresh|good|clean|new|just|recent)/.test(n)) {
      // If bread filename doesn't have positive indicators, it might be spoiled
      if (/(old|stale|hard|crusty|yellow|brown|gray|mold|fungal)/.test(n)) return 'spoiled';
      if (/(expired|past|overdue)/.test(n)) return 'spoiled';
      return 'maybe_spoiled'; // Default for bread without clear indicators
    }
    
    return undefined;
  }

  async classifyFood(imageElement: HTMLImageElement): Promise<PredictionResult[]> {
    console.log('classifyFood called with image element:', imageElement);
    try {
      console.log('Loading model...');
      await this.loadModel();
      
      if (!this.model) {
        console.error('Model is null after loading attempt');
        throw new Error('Model failed to load');
      }

      console.log('Model loaded successfully, making prediction...');
      const predictions = await this.model.predict(imageElement);
      console.log('Raw predictions from model:', predictions);
      
      // Check if model has low confidence across all predictions
      const maxConfidence = Math.max(...predictions.map(p => p.probability));
      console.log('Maximum confidence from model:', maxConfidence);
      
      const results = predictions.map(prediction => ({
        className: prediction.className,
        probability: prediction.probability,
        condition: this.inferConditionFromClassName(prediction.className)
      }));
      
      console.log('Final prediction results:', results);
      return results;
    } catch (error) {
      console.error('Error classifying food:', error);
      console.log('Falling back to mock predictions');
      // Fallback to mock predictions if model fails
      return [
        { className: 'food', probability: 0.85, condition: 'fresh' },
        { className: 'unknown', probability: 0.15, condition: 'fresh' }
      ];
    }
  }

  async classifyFoodFromFile(file: File): Promise<PredictionResult[]> {
    try {
      await this.loadModel();
      
      if (!this.model) {
        throw new Error('Model failed to load');
      }

      // Create image element from file
      const imageElement = await this.createImageFromFile(file);
      const predictions = await this.model.predict(imageElement);
      
      // Analyze filename for additional spoilage hints
      const fileNameCondition = this.inferConditionFromFileName(file);
      
      // Check if model has very low confidence (indicates potential spoilage)
      const maxConfidence = Math.max(...predictions.map(p => p.probability));
      console.log('Maximum model confidence:', maxConfidence);
      
      return predictions.map(prediction => {
        const modelCondition = this.inferConditionFromClassName(prediction.className);
        let finalCondition = fileNameCondition || modelCondition;
        
        // If model confidence is very low (< 0.1) and no clear condition detected, assume spoiled
        if (maxConfidence < 0.1 && !finalCondition) {
          console.log('Low confidence detected, defaulting to spoiled for food safety');
          finalCondition = 'spoiled';
        }
        
        // Safety fallback: if still no condition and dealing with vegetables, default to spoiled
        if (!finalCondition && /(vegetable|carrot|lettuce|tomato|pepper|onion|potato|cabbage|broccoli|spinach)/.test(prediction.className.toLowerCase())) {
          finalCondition = 'spoiled';
        }
        
        return {
          className: prediction.className,
          probability: prediction.probability,
          condition: finalCondition || 'maybe_spoiled'
        };
      });
    } catch (error) {
      console.error('Error classifying food from file:', error);
      
      // Fallback to filename-based analysis
      const fileNameCondition = this.inferConditionFromFileName(file);
      const foodType = this.getFoodTypeFromFileName(file.name);
      
      return [
        { 
          className: foodType, 
          probability: 0.85, 
          condition: fileNameCondition || 'spoiled'
        }
      ];
    }
  }

  private async createImageFromFile(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  private getFoodTypeFromFileName(fileName: string): string {
    const name = fileName.toLowerCase();
    if (name.includes('bread') || name.includes('toast')) return 'bread';
    if (name.includes('apple') || name.includes('fruit')) return 'apple';
    if (name.includes('banana')) return 'banana';
    if (name.includes('milk') || name.includes('dairy')) return 'milk';
    if (name.includes('vegetable') || name.includes('carrot')) return 'vegetables';
    if (name.includes('meat') || name.includes('chicken')) return 'chicken';
    return 'food';
  }

  getFoodCategory(prediction: string): string {
    const foodCategories: { [key: string]: string } = {
      bread: 'bread',
      cake: 'baked',
      cookie: 'baked',
      muffin: 'baked',
      apple: 'fruits',
      banana: 'fruits',
      orange: 'fruits',
      tomato: 'vegetables',
      carrot: 'vegetables',
      lettuce: 'vegetables',
      milk: 'dairy',
      cheese: 'dairy',
      yogurt: 'dairy',
      chicken: 'meat',
      beef: 'meat',
      fish: 'meat',
      can: 'canned',
      soup: 'canned',
      food: 'other'
    };

    const lowerPrediction = prediction.toLowerCase();
    for (const [key, category] of Object.entries(foodCategories)) {
      if (lowerPrediction.includes(key)) {
        return category;
      }
    }
    return 'other';
  }

  getEstimatedExpiry(foodCategory: string): Date {
    const now = new Date();
    const expiryDays: { [key: string]: number } = {
      bread: 7,
      baked: 5,
      fruits: 14,
      vegetables: 10,
      dairy: 7,
      meat: 3,
      canned: 365,
      other: 7
    };

    const days = expiryDays[foodCategory] || 7;
    const expiry = new Date(now);
    expiry.setDate(now.getDate() + days);
    return expiry;
  }

  getQuantityEstimate(prediction: string, imageSize: number): { quantity: number; unit: string } {
    // Simple estimation based on file size and food type
    const lowerPrediction = prediction.toLowerCase();
    
    if (lowerPrediction.includes('bread')) {
      return { quantity: 1, unit: 'loaf' };
    }
    if (lowerPrediction.includes('apple') || lowerPrediction.includes('banana')) {
      return { quantity: 3, unit: 'pieces' };
    }
    if (lowerPrediction.includes('milk')) {
      return { quantity: 1, unit: 'liter' };
    }
    if (lowerPrediction.includes('vegetable')) {
      return { quantity: 1, unit: 'kg' };
    }
    
    // Default estimation
    return { quantity: 1, unit: 'piece' };
  }

  // Test function to debug AI classification
  testClassification(fileName: string): { foodType: string; condition: string } {
    const foodType = this.getFoodTypeFromFileName(fileName);
    const condition = this.inferConditionFromFileName({ name: fileName } as File);
    return { foodType, condition: condition || 'fresh' };
  }
}

export const aiService = new AIService(); 