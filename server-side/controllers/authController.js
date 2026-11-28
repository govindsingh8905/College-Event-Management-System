import User from '../models/User.js';
import { generateToken } from '../utils/token.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENROLLMENT_REGEX = /^[A-Za-z0-9-]{4,24}$/;

/**
 * Public Student Registration.
 * Strictly assigns role='student' regardless of request body to prevent privilege escalation.
 * Route: POST /api/auth/register
 */
export async function register(req, res, next) {
  try {
    const {
      name,
      email,
      enrollmentNumber,
      department,
      semester,
      contactNumber,
      password,
      confirmPassword,
    } = req.body || {};

    const trimmedName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedEnrollment = String(enrollmentNumber || '').trim();

    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters long.',
      });
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid college email address.',
      });
    }

    if (!ENROLLMENT_REGEX.test(trimmedEnrollment)) {
      return res.status(400).json({
        success: false,
        message: 'Enrollment number must be 4-24 alphanumeric characters.',
      });
    }

    if (!password || String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this college email already exists.',
      });
    }

    const existingEnrollment = await User.findOne({ enrollmentNumber: trimmedEnrollment });
    if (existingEnrollment) {
      return res.status(400).json({
        success: false,
        message: 'This enrollment number is already registered.',
      });
    }

    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      enrollmentNumber: trimmedEnrollment,
      department: department ? String(department).trim() : '',
      semester: semester ? Number(semester) : undefined,
      contactNumber: contactNumber ? String(contactNumber).trim() : '',
      password: String(password),
      role: 'student',
      status: 'active',
    });

    const token = generateToken(user._id, user.role);

    return res.status(201).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Student Portal Sign In.
 * Route: POST /api/auth/login
 */
export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address and password.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact campus administration.',
      });
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Institutional Portal Sign In (Organizers and Administrators only).
 * Route: POST /api/auth/institutional-login
 */
export async function institutionalLogin(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid institutional email address and password.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.role === 'student') {
      return res.status(403).json({
        success: false,
        message: 'Please use the Student Portal to log in.',
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your institutional account has been deactivated. Contact campus administration.',
      });
    }

    const token = generateToken(user._id, user.role);

    return res.status(200).json({
      success: true,
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Retrieve authenticated user profile.
 * Route: GET /api/auth/me
 */
export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

/**
 * Update allowed profile fields for authenticated user.
 * Route: PUT /api/auth/me
 */
export async function updateProfile(req, res, next) {
  try {
    const { name, department, semester, contactNumber } = req.body || {};
    const updates = {};

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (trimmed.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Name must be at least 2 characters long.',
        });
      }
      updates.name = trimmed;
    }

    if (department !== undefined) {
      updates.department = String(department).trim();
    }

    if (contactNumber !== undefined) {
      updates.contactNumber = String(contactNumber).trim();
    }

    if (semester !== undefined && semester !== '') {
      const semNum = Number(semester);
      if (!Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
        return res.status(400).json({
          success: false,
          message: 'Semester must be an integer between 1 and 12.',
        });
      }
      updates.semester = semNum;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      user: updatedUser,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Acknowledge stateless JWT logout request.
 * Route: POST /api/auth/logout
 */
export async function logout(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}
