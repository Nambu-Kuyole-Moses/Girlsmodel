const mongoose = require('mongoose');

const admissionSchema = new mongoose.Schema({
  student: {
    firstName: {
      type: String,
      required: [true, 'Please add first name'],
      trim: true
    },
    middleName: {
      type: String,
      trim: true
    },
    lastName: {
      type: String,
      required: [true, 'Please add last name'],
      trim: true
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Please add date of birth']
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', null],
      default: null
    }
  },
  contact: {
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
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: {
        type: String,
        default: 'Ghana'
      }
    }
  },
  academic: {
    previousSchool: {
      type: String,
      required: [true, 'Please add previous school']
    },
    lastClass: {
      type: String,
      required: [true, 'Please add last class attended']
    },
    grade: {
      type: String,
      required: [true, 'Please add last grade obtained']
    },
    applyingFor: {
      type: String,
      required: [true, 'Please select class applying for']
    },
    academicYear: {
      type: String,
      required: [true, 'Please select academic year']
    }
  },
  parents: {
    father: {
      name: String,
      occupation: String,
      phone: String,
      email: String
    },
    mother: {
      name: String,
      occupation: String,
      phone: String,
      email: String
    },
    guardian: {
      name: String,
      relationship: String,
      occupation: String,
      phone: String,
      email: String,
      address: String
    }
  },
  documents: {
    birthCertificate: String,
    previousReportCard: String,
    recommendationLetter: String,
    medicalReport: String,
    passportPhoto: String
  },
  status: {
    type: String,
    enum: ['pending', 'under_review', 'accepted', 'rejected', 'waitlisted'],
    default: 'pending'
  },
  admissionNumber: {
    type: String,
    unique: true
  },
  admissionDate: Date,
  notes: String,
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Generate admission number before saving
admissionSchema.pre('save', async function(next) {
  if (this.isNew) {
    const year = new Date().getFullYear();
    const count = await this.constructor.countDocuments();
    this.admissionNumber = `KGM${year}${(count + 1).toString().padStart(4, '0')}`;
  }
  next();
});

// Static method to get admission statistics
admissionSchema.statics.getAdmissionStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$count' },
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
        statuses: 1
      }
    }
  ]);

  return stats[0] || { total: 0, statuses: {} };
};

// Call getAdmissionStats after save
admissionSchema.post('save', function() {
  this.constructor.getAdmissionStats();
});

// Call getAdmissionStats after remove
admissionSchema.post('remove', function() {
  this.constructor.getAdmissionStats();
});

module.exports = mongoose.model('Admission', admissionSchema);
