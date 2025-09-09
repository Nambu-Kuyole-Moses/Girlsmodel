const mongoose = require('mongoose');

const facilitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a facility name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    index: true
  },
  description: {
    type: String,
    required: [true, 'Please add a description']
  },
  images: [{
    type: String,
    required: [true, 'Please add at least one image']
  }],
  featuredImage: {
    type: String,
    required: [true, 'Please add a featured image']
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: [
      'academic', 
      'residential', 
      'sports', 
      'recreational', 
      'dining', 
      'other'
    ]
  },
  capacity: {
    type: Number,
    required: function() {
      return this.category === 'academic' || this.category === 'residential';
    }
  },
  features: [String],
  isActive: {
    type: Boolean,
    default: true
  },
  location: {
    type: String,
    required: [true, 'Please add a location']
  },
  contactPerson: {
    name: String,
    email: String,
    phone: String
  },
  operatingHours: {
    weekdays: {
      open: String,
      close: String
    },
    weekends: {
      open: String,
      close: String
    },
    notes: String
  },
  lastRenovation: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Create facility slug from the name
facilitySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().split(' ').join('-');
  }
  next();
});

// Add a text index for search functionality
facilitySchema.index({
  name: 'text',
  description: 'text',
  category: 'text',
  features: 'text'
}, {
  weights: {
    name: 10,
    category: 5,
    description: 1,
    features: 2
  }
});

module.exports = mongoose.model('Facility', facilitySchema);
