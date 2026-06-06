const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Room name is required'], unique: true },
    capacity: { type: Number, required: [true, 'Capacity is required'] },
    location: String,
    facilities: [String],
    status: {
      type: String,
      enum: ['available', 'under_maintenance', 'unavailable'],
      default: 'available',
    },
  },
  { timestamps: true }
);

// room name is already indexed via unique: true in schema
// roomSchema.index({ name: 1 }, { unique: true });
roomSchema.index({ status: 1 });

module.exports = mongoose.model('Room', roomSchema);
