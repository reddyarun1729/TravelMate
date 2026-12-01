import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { requireTripRole } from '../middleware/authorize.js';
import { validateBody } from '../middleware/validate.js';
import {
  createTripSchema,
  updateTripSchema,
  createInvitationSchema,
  updateRoleSchema,
  createItinerarySchema,
  updateItinerarySchema,
  createExpenseSchema,
  createPollSchema,
} from '../utils/schemas.js';
import {
  createTrip,
  listTrips,
  getTripById,
  updateTrip,
  deleteTrip,
} from '../controllers/tripController.js';
import {
  listTripMembers,
  updateMemberRole,
  removeTripMember,
} from '../controllers/memberController.js';
import {
  createInvitation,
  listTripInvitations,
} from '../controllers/invitationController.js';
import {
  listItinerary,
  createItineraryItem,
  updateItineraryItem,
  deleteItineraryItem,
} from '../controllers/itineraryController.js';
import {
  listTripExpenses,
  createExpense,
  deleteExpense,
} from '../controllers/expenseController.js';
import { listTripPolls, createPoll } from '../controllers/pollController.js';

const router = Router();

router.use(authenticate);

// Trips CRUD
router.post('/', validateBody(createTripSchema), createTrip);
router.get('/', listTrips);
router.get('/:id', requireTripRole(['owner', 'admin', 'member']), getTripById);
router.put('/:id', requireTripRole(['owner', 'admin']), validateBody(updateTripSchema), updateTrip);
router.delete('/:id', requireTripRole(['owner']), deleteTrip);

// Members & Roles
router.get('/:id/members', requireTripRole(['owner', 'admin', 'member']), listTripMembers);
router.patch('/:id/members/:memberId', requireTripRole(['owner']), validateBody(updateRoleSchema), updateMemberRole);
router.delete('/:id/members/:memberId', requireTripRole(['owner', 'admin', 'member']), removeTripMember);

// Invitations
router.post('/:id/invitations', requireTripRole(['owner', 'admin']), validateBody(createInvitationSchema), createInvitation);
router.get('/:id/invitations', requireTripRole(['owner', 'admin']), listTripInvitations);

// Itinerary
router.get('/:id/itinerary', requireTripRole(['owner', 'admin', 'member']), listItinerary);
router.post('/:id/itinerary', requireTripRole(['owner', 'admin', 'member']), validateBody(createItinerarySchema), createItineraryItem);
router.put('/:id/itinerary/:itemId', requireTripRole(['owner', 'admin', 'member']), validateBody(updateItinerarySchema), updateItineraryItem);
router.delete('/:id/itinerary/:itemId', requireTripRole(['owner', 'admin', 'member']), deleteItineraryItem);

// Expenses
router.get('/:id/expenses', requireTripRole(['owner', 'admin', 'member']), listTripExpenses);
router.post('/:id/expenses', requireTripRole(['owner', 'admin', 'member']), validateBody(createExpenseSchema), createExpense);
router.delete('/:id/expenses/:expenseId', requireTripRole(['owner', 'admin', 'member']), deleteExpense);

// Trip Polls
router.get('/:id/polls', requireTripRole(['owner', 'admin', 'member']), listTripPolls);
router.post('/:id/polls', requireTripRole(['owner', 'admin', 'member']), validateBody(createPollSchema), createPoll);

export default router;
