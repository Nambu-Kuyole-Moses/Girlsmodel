const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  phone: {
    type: String,
    maxlength: [20, 'Phone number can not be longer than 20 characters']
  },
  subject: {
    type: String,
    required: [true, 'Please add a subject'],
    maxlength: [100, 'Subject cannot be more than 100 characters']
  },
  message: {
    type: String,
    required: [true, 'Please add a message']
  },
  status: {
    type: String,
    enum: ['new', 'in_progress', 'resolved', 'spam'],
    default: 'new'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  assignedTo: {
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  },
  response: {
    message: String,
    respondedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    respondedAt: Date
  },
  source: {
    type: String,
    enum: ['website', 'email', 'phone', 'in_person', 'other'],
    default: 'website'
  },
  metadata: {
    ipAddress: String,
    userAgent: String,
    referrer: String,
    pageUrl: String
  }
}, {
  timestamps: true
});

// Add text index for search
contactSchema.index({
  name: 'text',
  email: 'text',
  subject: 'text',
  message: 'text'
});

// Static method to get contact statistics
contactSchema.statics.getContactStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        avgResponseTime: { $avg: { $subtract: ['$response.respondedAt', '$createdAt'] } }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$count' },
        statuses: {
          $push: {
            status: '$_id',
            count: '$count',
            avgResponseTime: '$avgResponseTime'
          }
        },
        avgResponseTime: { $avg: '$avgResponseTime' }
      }
    },
    {
      $addFields: {
        statuses: {
          $arrayToObject: {
            $map: {
              input: '$statuses',
              as: 'status',
              in: { 
                k: '$$status.status', 
                v: {
                  count: '$$status.count',
                  avgResponseTime: '$$status.avgResponseTime'
                }
              }
            }
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        total: 1,
        statuses: 1,
        avgResponseTime: 1
      }
    }
  ]);

  return stats[0] || { 
    total: 0, 
    statuses: {},
    avgResponseTime: null
  };
};

// Call getContactStats after save
contactSchema.post('save', function() {
  this.constructor.getContactStats();
});

module.exports = mongoose.model('Contact', contactSchema);
