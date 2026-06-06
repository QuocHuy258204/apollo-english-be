const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const roomValidator = require('../validators/roomValidator');
const RoomController = require('../controllers/roomController');

const router = express.Router();

/**
 * @swagger
 * /rooms:
 *   get:
 *     summary: Get all rooms
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [available, under_maintenance, unavailable] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of rooms
 */
router.get('/', RoomController.getAllRooms);
router.post('/bulk', authorize('admin'), RoomController.bulkCreateRooms);

/**
 * @swagger
 * /rooms/{roomId}:
 *   get:
 *     summary: Get room by ID
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Room data
 *       404:
 *         description: Room not found
 */
router.get('/:roomId', RoomController.getRoomById);

/**
 * @swagger
 * /rooms:
 *   post:
 *     summary: Create a room (Admin only)
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, capacity]
 *             properties:
 *               name: { type: string, example: "Room 101" }
 *               capacity: { type: integer, example: 25 }
 *               location: { type: string, example: "Building A, Floor 1" }
 *               facilities: { type: array, items: { type: string }, example: ["Projector", "Whiteboard"] }
 *     responses:
 *       201:
 *         description: Room created
 *       409:
 *         description: Room name already exists
 */
router.post('/', authorize('admin'), validate(roomValidator.createRoom), RoomController.createRoom);

/**
 * @swagger
 * /rooms/{roomId}:
 *   put:
 *     summary: Update room (Admin only)
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Room'
 *     responses:
 *       200:
 *         description: Room updated
 */
router.put('/:roomId', authorize('admin'), validate(roomValidator.updateRoom), RoomController.updateRoom);

/**
 * @swagger
 * /rooms/{roomId}:
 *   delete:
 *     summary: Delete room (Admin only)
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Room deleted
 */
router.delete('/:roomId', authorize('admin'), RoomController.deleteRoom);

module.exports = router;
