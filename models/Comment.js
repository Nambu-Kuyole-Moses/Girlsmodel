const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, 'Please add a comment'],
    trim: true,
    maxlength: [1000, 'Comment cannot be more than 1000 characters']
  },
  blog: {
    type: mongoose.Schema.ObjectId,
    ref: 'Blog',
    required: [true, 'Please specify a blog post']
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Please specify a user']
  },
  parentComment: {
    type: mongoose.Schema.ObjectId,
    ref: 'Comment',
    default: null
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'spam'],
    default: 'pending'
  },
  likes: [{
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  }],
  dislikes: [{
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  }],
  isEdited: {
    type: Boolean,
    default: false
  },
  metadata: {
    ipAddress: String,
    userAgent: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Add a text index for search
commentSchema.index({ content: 'text' });

// Add a compound index for better query performance
commentSchema.index({ blog: 1, status: 1, createdAt: -1 });

// Virtual for replies (nested comments)
commentSchema.virtual('replies', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentComment',
  justOne: false
});

// Static method to get comment statistics for a blog post
commentSchema.statics.getCommentStats = async function(blogId) {
  const stats = await this.aggregate([
    {
      $match: { blog: mongoose.Types.ObjectId(blogId) }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalLikes: { $sum: { $size: '$likes' } },
        totalDislikes: { $sum: { $size: '$dislikes' } }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$count' },
        totalLikes: { $sum: '$totalLikes' },
        totalDislikes: { $sum: '$totalDislikes' },
        statuses: {
          $push: {
            status: '$_id',
            count: '$count'
          }
        }
      }
    },
    {
      $addFields: {
        statuses: {
          $arrayToObject: {
            $map: {
              input: '$statuses',
              as: 'status',
              in: { k: '$$status.status', v: '$$status.count' }
            }
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        total: 1,
        totalLikes: 1,
        totalDislikes: 1,
        statuses: 1
      }
    }
  ]);

  return stats[0] || { 
    total: 0, 
    totalLikes: 0,
    totalDislikes: 0,
    statuses: {}
  };
};

// Call getCommentStats after save
commentSchema.post('save', async function() {
  await this.constructor.getCommentStats(this.blog);
});

// Call getCommentStats after remove
commentSchema.post('remove', async function() {
  await this.constructor.getCommentStats(this.blog);
});

// Prevent duplicate likes/dislikes
commentSchema.pre('save', function(next) {
  // Remove user from likes if they're in dislikes and vice versa
  if (this.isModified('likes') && this.likes.length) {
    this.dislikes = this.dislikes.filter(
      userId => !this.likes.includes(userId)
    );
  }
  
  if (this.isModified('dislikes') && this.dislikes.length) {
    this.likes = this.likes.filter(
      userId => !this.dislikes.includes(userId)
    );
  }
  
  next();
});

module.exports = mongoose.model('Comment', commentSchema);
