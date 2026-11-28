const test = require("node:test");
const assert = require("node:assert/strict");

const ContactRequest = require("../models/ContactRequest");
const User = require("../models/User");
const {
  getMySentContactRequests,
  getAcceptedContact,
  updateContactRequestStatus,
} = require("../controllers/contactRequestController");
const { registerUser } = require("../controllers/authController");
const { getMatchingDonors } = require("../controllers/bloodRequestController");

const createMockRes = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

test("getMySentContactRequests hides donorId identity unless ACCEPTED", async () => {
  const originalFind = ContactRequest.find;

  ContactRequest.find = () => ({
    sort: () => ({
      populate: () => ({
        populate: async () => [
          {
            toObject: () => ({
              _id: "c1",
              status: "PENDING",
              donorId: { _id: "d1", name: "Secret Pending Donor" },
              bloodRequestId: { bloodGroup: "O+", units: 1, urgency: "HIGH" },
            }),
          },
          {
            toObject: () => ({
              _id: "c2",
              status: "REJECTED",
              donorId: { _id: "d2", name: "Secret Rejected Donor" },
              bloodRequestId: { bloodGroup: "O+", units: 1, urgency: "HIGH" },
            }),
          },
          {
            toObject: () => ({
              _id: "c3",
              status: "ACCEPTED",
              donorId: { _id: "d3", name: "Consenting Donor" },
              bloodRequestId: { bloodGroup: "O+", units: 1, urgency: "HIGH" },
            }),
          },
        ],
      }),
    }),
  });

  try {
    const res = createMockRes();
    await getMySentContactRequests({ user: { _id: "u1" } }, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.requests[0].donorId, null);
    assert.equal(res.body.requests[1].donorId, null);
    assert.equal(res.body.requests[2].donorId.name, "Consenting Donor");
  } finally {
    ContactRequest.find = originalFind;
  }
});

test("getAcceptedContact blocks contact details when blood request is CANCELLED or EXPIRED", async () => {
  const originalFindOne = ContactRequest.findOne;
  const validId = "507f1f77bcf86cd799439011";

  ContactRequest.findOne = () => ({
    populate: () => ({
      populate: async () => ({
        _id: validId,
        donorId: { name: "Donor", phone: "9876543210" },
        bloodRequestId: { status: "CANCELLED" },
      }),
    }),
  });

  try {
    const res = createMockRes();
    await getAcceptedContact(
      { params: { requestId: validId }, user: { _id: "u1" } },
      res,
    );

    assert.equal(res.statusCode, 403);
    assert.equal(res.body.success, false);
  } finally {
    ContactRequest.findOne = originalFindOne;
  }
});

test("updateContactRequestStatus rejects accepting an expired blood request", async () => {
  const originalFindOne = ContactRequest.findOne;
  const originalUpdateMany = ContactRequest.updateMany;
  const validId = "507f1f77bcf86cd799439011";
  let savedStatus = null;

  ContactRequest.findOne = () => ({
    populate: async () => ({
      _id: validId,
      status: "PENDING",
      bloodRequestId: {
        _id: "507f1f77bcf86cd799439012",
        status: "OPEN",
        requiredBy: new Date(Date.now() - 60_000),
        async save() {
          savedStatus = this.status;
        },
      },
    }),
  });
  ContactRequest.updateMany = async () => ({});

  try {
    const res = createMockRes();
    await updateContactRequestStatus(
      {
        params: { requestId: validId },
        body: { status: "ACCEPTED" },
        user: { _id: "u1" },
      },
      res,
    );

    assert.equal(res.statusCode, 400);
    assert.equal(savedStatus, "EXPIRED");
  } finally {
    ContactRequest.findOne = originalFindOne;
    ContactRequest.updateMany = originalUpdateMany;
  }
});

test("registerUser returns phone-specific 409 message for duplicate phone", async () => {
  const originalFindOne = User.findOne;

  User.findOne = async () => ({
    email: "other@example.com",
    phone: "9876543210",
  });

  try {
    const res = createMockRes();
    await registerUser(
      {
        body: {
          name: "Test User",
          email: "new@example.com",
          phone: "9876543210",
          password: "Password@1",
        },
      },
      res,
    );

    assert.equal(res.statusCode, 409);
    assert.match(res.body.message, /phone/i);
  } finally {
    User.findOne = originalFindOne;
  }
});

test("getMatchingDonors validates invalid ObjectId with 400 instead of 500", async () => {
  const res = createMockRes();
  await getMatchingDonors(
    { params: { requestId: "not-an-object-id" }, user: { _id: "u1" }, query: {} },
    res,
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, "Invalid blood request ID");
});
