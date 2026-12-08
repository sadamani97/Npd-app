import { Op } from "sequelize";
import { User } from "../models/user.model.js";
import { VacatedUser } from "../models/vacateduser.model.js";
import { Room } from "../models/room.model.js";
import { ElectricityMeter } from "../models/electricityMeter.model.js";
import { recalculateRoomElectricityCharges } from "./electricityMeter.controller.js";
import {
  refreshRoomStatus,
  normalizeRoomType,
  normalizeAcStatus,
  getRoomAssignmentCapacity,
  countActiveResidentsInRoom,
  inferFloorNumber
} from "../utils/roomSync.js";
import { getHostelFilter } from "../middlewares/hostelIsolation.middleware.js";
import bcrypt from "bcryptjs";

const IMAGE_UPLOAD_FIELDS = new Set([
  "photo",
  "aadhar_front_image",
  "aadhar_back_image",
  "work_college_id_image",
  "bike_image"
]);

const extractUploadedImages = (req) => {
  const images = {};
  const files = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);
  for (const file of files) {
    if (!file?.buffer) continue;
    const field = IMAGE_UPLOAD_FIELDS.has(file.fieldname) ? file.fieldname : "photo";
    images[field] = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;
  }
  return images;
};

const parseBooleanFlag = (val, fallback = false) => {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "boolean") return val;
  const normalized = String(val).trim().toLowerCase();
  if (["true", "yes", "1", "y", "agree", "accepted"].includes(normalized)) return true;
  if (["false", "no", "0", "n"].includes(normalized)) return false;
  return fallback;
};

const normalizeSharingToRoomType = (val, fallback = "DOUBLE_SHARE") => {
  if (!val) return fallback;
  const s = String(val).trim().toUpperCase();
  if (s === "1" || s.includes("SINGLE")) return "SINGLE_SHARE";
  if (s === "2" || s.includes("DOUBLE")) return "DOUBLE_SHARE";
  if (s === "3" || s.includes("TRIPLE")) return "TRIPLE_SHARE";
  if (s === "4" || s.includes("FOUR")) return "FOUR_SHARE";
  if (s === "5" || s.includes("FIVE")) return "FIVE_SHARE";
  if (s === "6" || s.includes("SIX")) return "SIX_SHARE";
  return normalizeRoomType(val);
};

const inferOccupationFromReason = (reason, fallback = null) => {
  if (!reason) return fallback;
  const r = String(reason).trim().toLowerCase();
  if (r.includes("educat") || r.includes("study") || r.includes("student") || r.includes("college") || r.includes("school")) {
    return "STUDYING";
  }
  if (r.includes("work") || r.includes("job") || r.includes("intern") || r.includes("employ")) {
    return "WORKING";
  }
  return fallback;
};

const validateRoomDetailsMatch = async (blockNumber, roomNumber, roomType, acStatus) => {
  if (!blockNumber || !roomNumber) return null;

  const room = await Room.findOne({
    where: {
      block_number: blockNumber,
      room_number: roomNumber
    }
  });

  if (!room) {
    return "Enter correct sharing type or room type";
  }

  const roomTypeMismatch = normalizeRoomType(room.room_type) !== normalizeRoomType(roomType);
  const acMismatch = normalizeAcStatus(room.ac_status) !== normalizeAcStatus(acStatus);

  if (roomTypeMismatch || acMismatch) {
    return "Enter correct sharing type or room type";
  }

  return null;
};

export const addUser = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      name,
      phone,
      email,
      password,
      block_number,
      room_number,
      room_type,
      ac_status,
      ...otherData
    } = body;

    // Check if user already exists by email
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "User with this email already exists" });
    }

    // Check if user already exists by phone
    const existingUserByPhone = await User.findOne({ where: { phone } });
    if (existingUserByPhone) {
      return res.status(400).json({ success: false, message: "User with this phone number already exists" });
    }

    const normalizedBlock = String(block_number || "").trim();
    const normalizedRoom = String(room_number || "").trim();
    const normalizedRoomType = normalizeRoomType(room_type);
    const normalizedAcStatus = normalizeAcStatus(ac_status);

    if (normalizedBlock && normalizedRoom) {
      const roomMismatchError = await validateRoomDetailsMatch(
        normalizedBlock,
        normalizedRoom,
        normalizedRoomType,
        normalizedAcStatus
      );
      if (roomMismatchError) {
        return res.status(400).json({
          success: false,
          message: roomMismatchError
        });
      }

      const capacity = await getRoomAssignmentCapacity(
        normalizedBlock,
        normalizedRoom,
        normalizedRoomType
      );

      if (capacity != null) {
        const currentCount = await countActiveResidentsInRoom(normalizedBlock, normalizedRoom);

        if (currentCount >= capacity) {
          return res.status(400).json({
            success: false,
            message: `This room is full. Maximum ${capacity} resident(s) allowed for this room.`
          });
        }
      }
    }

    if (!password) {
      return res.status(400).json({ success: false, message: "Password is required" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Handle multi-field image uploads
    const uploadedImages = extractUploadedImages(req);
    const cleanedOtherData = { ...otherData };
    if (cleanedOtherData.has_two_wheeler !== undefined) {
      cleanedOtherData.has_two_wheeler = parseBooleanFlag(cleanedOtherData.has_two_wheeler, false);
    }
    if (cleanedOtherData.declaration_accepted !== undefined) {
      cleanedOtherData.declaration_accepted = parseBooleanFlag(cleanedOtherData.declaration_accepted, false);
    }
    if (cleanedOtherData.rules_accepted !== undefined) {
      cleanedOtherData.rules_accepted = parseBooleanFlag(cleanedOtherData.rules_accepted, false);
    }

    const user = await User.create({
      name,
      phone,
      email,
      password: hashedPassword,
      block_number: normalizedBlock,
      room_number: normalizedRoom,
      room_type: normalizedRoomType,
      ac_status: normalizedAcStatus,
      ...cleanedOtherData,
      ...uploadedImages,
      join_date: cleanedOtherData.join_date ? new Date(cleanedOtherData.join_date) : new Date(),
      hostel_id: req.user.hostel_id || otherData.hostel_id || null,
      status: "ACTIVE"
    });

    if (normalizedBlock && normalizedRoom) {
      const room = await Room.findOne({
        where: { block_number: normalizedBlock, room_number: normalizedRoom }
      });
      if (room) {
        user.rent_amount = room.base_rent || user.rent_amount;
        user.total_charges = parseFloat((parseFloat(user.rent_amount || 0) + parseFloat(user.electricity_charges || 0)).toFixed(2));
        await user.save();
      }
    }

    await refreshRoomStatus(normalizedBlock, normalizedRoom);

    // Sync initial electricity meter reading if provided
    const initialMeterReading = body.electricity_meter_reading;
    if (normalizedBlock && normalizedRoom && initialMeterReading !== undefined && initialMeterReading !== "") {
      const readingVal = parseFloat(initialMeterReading);
      if (!isNaN(readingVal)) {
        let meter = await ElectricityMeter.findOne({
          where: { block_number: normalizedBlock, room_number: normalizedRoom }
        });
        if (meter) {
          const prev = Number(meter.current_reading || 0);
          const units = readingVal - prev;
          meter.previous_reading = prev;
          meter.current_reading = readingVal;
          meter.units_consumed = units >= 0 ? units : 0;
          meter.monthly_charge = meter.units_consumed * (meter.rate_per_unit || 15.00);
          meter.last_reading_date = new Date();
          await meter.save();
        } else {
          const roomObj = await Room.findOne({
            where: { block_number: normalizedBlock, room_number: normalizedRoom }
          });
          const meterNumber = roomObj?.electricity_meter_number || `M-${normalizedBlock}-${normalizedRoom}`;
          await ElectricityMeter.create({
            meter_number: meterNumber,
            block_number: normalizedBlock,
            floor_number: roomObj?.floor_number || String(normalizedRoom[0] || "1"),
            room_number: normalizedRoom,
            current_reading: readingVal,
            previous_reading: readingVal,
            units_consumed: 0,
            monthly_charge: 0,
            last_reading_date: new Date(),
            rate_per_unit: 15.00,
            status: "ACTIVE"
          });
        }
      }
    }

    if (normalizedBlock && normalizedRoom) {
      await recalculateRoomElectricityCharges(normalizedBlock, normalizedRoom);
      await user.reload();
    }

    res.status(201).json({ 
      success: true, 
      message: "Resident added successfully", 
      data: user 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const where = { status: "ACTIVE", role: "USER" };
    if (req?.user?.role !== "SUPER_ADMIN") {
      Object.assign(where, getHostelFilter(req.user));
    }

    // Exclude heavy Base64 photo in list view to avoid massive payloads
    const users = await User.findAll({
      where,
      attributes: { exclude: ["password", "photo"] },
      order: [["createdAt", "DESC"]]
    });

    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err?.message || "Failed to fetch residents" });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id, {
      attributes: { exclude: ["password"] }
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (req.user.role !== "SUPER_ADMIN" && user.hostel_id && req.user.hostel_id !== user.hostel_id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getVacatedUsers = async (req, res) => {
  try {
    const users = await VacatedUser.findAll({
      order: [["vacatedAt", "DESC"]]
    });

    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const vacateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const previousBlock = user.block_number;
    const previousRoom = user.room_number;

    // Move to vacated list
    const vacatedData = {
      name: user.name,
      phone: user.phone,
      email: user.email,
      father_name: user.father_name,
      father_phone: user.father_phone,
      mother_phone: user.mother_phone,
      emergency_name: user.emergency_name,
      emergency_phone: user.emergency_phone,
      guardian_name: user.guardian_name,
      guardian_phone: user.guardian_phone,
      occupation: user.occupation,
      company_name: user.company_name,
      college_name: user.college_name,
      role: user.role
    };

    // include room and date information to allow precise billing calculations
    vacatedData.block_number = user.block_number;
    vacatedData.floor_number = user.floor_number;
    vacatedData.room_number = user.room_number;
    vacatedData.join_date = user.join_date;
    vacatedData.rent_amount = user.rent_amount;
    vacatedData.electricity_charges = user.electricity_charges;
    vacatedData.total_charges = user.total_charges;

    await VacatedUser.create(vacatedData);
    await user.destroy();
    await refreshRoomStatus(previousBlock, previousRoom);

    res.json({ 
      success: true, 
      message: "Resident vacated successfully and moved to vacated list" 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const FORBIDDEN_USER_UPDATE_KEYS = new Set([
  "password",
  "role",
  "status",
  "id",
  "createdAt",
  "updatedAt"
]);

const buildUserUpdatesFromBody = (body) => {
  const updates = {};
  Object.keys(body || {}).forEach((key) => {
    if (FORBIDDEN_USER_UPDATE_KEYS.has(key)) return;
    const value = body[key];
    if (value === undefined) return;
    updates[key] = value;
  });
  return updates;
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check authorization: allow user to update own profile or admin to update any
    if (req.user.role !== "ADMIN" && req.user.role !== "HOSTEL_ADMIN" && req.user.id !== parseInt(id)) {
      return res.status(403).json({ 
        success: false, 
        message: "You can only update your own profile" 
      });
    }

    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (req.user.role !== "SUPER_ADMIN" && user.hostel_id && req.user.hostel_id !== user.hostel_id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const body = req.body || {};
    const previousBlock = user.block_number;
    const previousRoom = user.room_number;

    const updates = buildUserUpdatesFromBody(body);

    const nextBlock = String(updates.block_number ?? user.block_number ?? "").trim();
    const nextRoom = String(updates.room_number ?? user.room_number ?? "").trim();
    const nextRoomType = normalizeRoomType(updates.room_type ?? user.room_type);

    if (Object.prototype.hasOwnProperty.call(updates, "room_type")) {
      updates.room_type = nextRoomType;
    }
    if (Object.prototype.hasOwnProperty.call(updates, "ac_status")) {
      updates.ac_status = normalizeAcStatus(updates.ac_status);
    }

    const uploadedImages = extractUploadedImages(req);
    Object.assign(updates, uploadedImages);
    if (updates.has_two_wheeler !== undefined) {
      updates.has_two_wheeler = parseBooleanFlag(updates.has_two_wheeler, user.has_two_wheeler);
    }
    if (updates.declaration_accepted !== undefined) {
      updates.declaration_accepted = parseBooleanFlag(updates.declaration_accepted, user.declaration_accepted);
    }
    if (updates.rules_accepted !== undefined) {
      updates.rules_accepted = parseBooleanFlag(updates.rules_accepted, user.rules_accepted);
    }

    const nextData = {
      ...user.toJSON(),
      ...updates,
      block_number: nextBlock || user.block_number,
      room_number: nextRoom || user.room_number,
      room_type: nextRoomType,
      ac_status: Object.prototype.hasOwnProperty.call(updates, "ac_status")
        ? updates.ac_status
        : normalizeAcStatus(user.ac_status)
    };

    if (nextBlock && nextRoom) {
      const roomMismatchError = await validateRoomDetailsMatch(
        nextBlock,
        nextRoom,
        nextRoomType,
        nextData.ac_status
      );
      if (roomMismatchError) {
        return res.status(400).json({
          success: false,
          message: roomMismatchError
        });
      }

      const capacity = await getRoomAssignmentCapacity(nextBlock, nextRoom, nextRoomType);

      if (capacity != null) {
        const currentCount = await countActiveResidentsInRoom(nextBlock, nextRoom, {
          excludeUserId: user.id
        });

        if (currentCount >= capacity) {
          return res.status(400).json({
            success: false,
            message: `This room is full. Maximum ${capacity} resident(s) allowed for this room.`
          });
        }
      }
    }

    if (updates.room_number !== undefined || updates.block_number !== undefined) {
      const rn = String(updates.room_number ?? user.room_number ?? "").trim();
      if (rn) {
        updates.floor_number = inferFloorNumber(rn);
      }
    }

    await user.update(updates);
    await user.reload({ attributes: { exclude: ["password"] } });

    if (nextBlock && nextRoom) {
      const room = await Room.findOne({
        where: { block_number: nextBlock, room_number: nextRoom }
      });
      if (room) {
        user.rent_amount = room.base_rent || user.rent_amount;
        user.total_charges = parseFloat((parseFloat(user.rent_amount || 0) + parseFloat(user.electricity_charges || 0)).toFixed(2));
        await user.save();
      }
    }

    const afterBlock = String(user.block_number ?? "").trim();
    const afterRoom = String(user.room_number ?? "").trim();

    // Reset meter for old room if resident changed rooms
    if ((previousBlock && previousRoom) && (previousBlock !== afterBlock || previousRoom !== afterRoom)) {
      try {
        const oldMeter = await ElectricityMeter.findOne({
          where: {
            block_number: previousBlock,
            room_number: previousRoom
          }
        });
        if (oldMeter) {
          oldMeter.previous_reading = 0;
          oldMeter.current_reading = 0;
          oldMeter.units_consumed = 0;
          oldMeter.monthly_charge = 0;
          oldMeter.last_reading_date = null;
          await oldMeter.save();
        }
      } catch (e) {
        console.log("Note: Could not reset meter for old room:", e.message);
      }
    }

    await refreshRoomStatus(previousBlock, previousRoom);
    if (afterBlock && afterRoom) {
      await refreshRoomStatus(afterBlock, afterRoom);
    }

    // Sync initial/current electricity meter reading if provided
    const initialMeterReading = body.electricity_meter_reading;
    if (afterBlock && afterRoom && initialMeterReading !== undefined && initialMeterReading !== "") {
      const readingVal = parseFloat(initialMeterReading);
      if (!isNaN(readingVal)) {
        let meter = await ElectricityMeter.findOne({
          where: { block_number: afterBlock, room_number: afterRoom }
        });
        if (meter) {
          const prev = Number(meter.current_reading || 0);
          const units = readingVal - prev;
          meter.previous_reading = prev;
          meter.current_reading = readingVal;
          meter.units_consumed = units >= 0 ? units : 0;
          meter.monthly_charge = meter.units_consumed * (meter.rate_per_unit || 15.00);
          meter.last_reading_date = new Date();
          await meter.save();
        } else {
          const roomObj = await Room.findOne({
            where: { block_number: afterBlock, room_number: afterRoom }
          });
          const meterNumber = roomObj?.electricity_meter_number || `M-${afterBlock}-${afterRoom}`;
          await ElectricityMeter.create({
            meter_number: meterNumber,
            block_number: afterBlock,
            floor_number: roomObj?.floor_number || String(afterRoom[0] || "1"),
            room_number: afterRoom,
            current_reading: readingVal,
            previous_reading: readingVal,
            units_consumed: 0,
            monthly_charge: 0,
            last_reading_date: new Date(),
            rate_per_unit: 15.00,
            status: "ACTIVE"
          });
        }
      }
    }

    if (previousBlock && previousRoom && (previousBlock !== afterBlock || previousRoom !== afterRoom)) {
      await recalculateRoomElectricityCharges(previousBlock, previousRoom);
    }
    if (afterBlock && afterRoom) {
      await recalculateRoomElectricityCharges(afterBlock, afterRoom);
      await user.reload();
    }

    res.json({
      success: true,
      message: "Resident updated successfully",
      data: user
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByPk(id);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (req.user.role !== "SUPER_ADMIN" && user.hostel_id && req.user.hostel_id !== user.hostel_id) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const previousBlock = user.block_number;
    const previousRoom = user.room_number;

    await user.destroy();
    await refreshRoomStatus(previousBlock, previousRoom);
    if (previousBlock && previousRoom) {
      await recalculateRoomElectricityCharges(previousBlock, previousRoom);
    }

    res.json({ 
      success: true, 
      message: "Resident deleted successfully" 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Webhook endpoint for Google Forms (via Google Apps Script) to create or update resident details.
 * Protected by GOOGLE_FORM_WEBHOOK_SECRET. Residents created here have password = null until they
 * activate their account on the Signup page using their registered email or phone number.
 */
export const syncGoogleFormResident = async (req, res) => {
  try {
    const expectedSecret = process.env.GOOGLE_FORM_WEBHOOK_SECRET;
    const providedSecret = req.headers["x-webhook-secret"] || req.body?.webhook_secret;

    if (!expectedSecret || providedSecret !== expectedSecret) {
      return res.status(401).json({ success: false, message: "Unauthorized webhook request" });
    }

    const body = req.body || {};
    const cleanName = body.name ? String(body.name).trim() : "";
    const cleanEmail = body.email ? String(body.email).trim().toLowerCase() : null;
    const cleanPhone = body.phone ? String(body.phone).replace(/\s+/g, "").trim() : null;

    if (!cleanName || (!cleanEmail && !cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Name and at least one of email or phone number are required"
      });
    }

    const lookupConditions = [];
    if (cleanEmail) lookupConditions.push({ email: cleanEmail });
    if (cleanPhone) lookupConditions.push({ phone: cleanPhone });

    let resident = await User.findOne({ where: { [Op.or]: lookupConditions } });

    const normalizedBlock = body.block_number ? String(body.block_number).trim() : resident?.block_number || null;
    const normalizedRoom = body.room_number ? String(body.room_number).trim() : resident?.room_number || null;
    const normalizedFloor = body.floor_number
      ? String(body.floor_number).trim()
      : (normalizedRoom ? inferFloorNumber(normalizedRoom) : resident?.floor_number || null);

    const reasonForStay = body.reason_for_stay ?? resident?.reason_for_stay ?? null;
    const inferredOccupation = body.occupation && ["WORKING", "STUDYING"].includes(String(body.occupation).toUpperCase())
      ? String(body.occupation).toUpperCase()
      : inferOccupationFromReason(reasonForStay, resident?.occupation || null);

    const institutionOrCompany = body.institution_or_company ?? resident?.institution_or_company ?? null;

    const payload = {
      name: cleanName,
      email: cleanEmail || resident?.email || null,
      phone: cleanPhone || resident?.phone || null,
      whatsapp_number: body.whatsapp_number ? String(body.whatsapp_number).replace(/\s+/g, "").trim() : (resident?.whatsapp_number || null),
      application_number: body.application_number ?? resident?.application_number ?? null,
      application_datetime: body.application_datetime ?? resident?.application_datetime ?? null,
      date_of_birth: body.date_of_birth ?? resident?.date_of_birth ?? null,
      marital_status: body.marital_status ?? resident?.marital_status ?? null,
      photo: body.photo ?? resident?.photo ?? null,

      // Room Details
      block_number: normalizedBlock,
      floor_number: normalizedFloor,
      room_number: normalizedRoom,
      room_type: normalizeSharingToRoomType(body.sharing || body.room_type, resident?.room_type || "DOUBLE_SHARE"),
      ac_status: body.ac_status ? normalizeAcStatus(body.ac_status) : (resident?.ac_status || "NON_AC"),
      expected_duration_of_stay: body.expected_duration_of_stay ?? resident?.expected_duration_of_stay ?? null,

      // Family & Guardian
      father_name: body.father_name ?? resident?.father_name ?? null,
      father_phone: body.father_phone ?? body.parent_phone ?? resident?.father_phone ?? null,
      mother_name: body.mother_name ?? resident?.mother_name ?? null,
      emergency_name: body.emergency_name ?? resident?.emergency_name ?? null,
      emergency_phone: body.emergency_phone ?? resident?.emergency_phone ?? null,
      guardian_name: body.guardian_name ?? resident?.guardian_name ?? null,
      guardian_phone: body.guardian_phone ?? resident?.guardian_phone ?? null,

      // Address
      address_line1: body.address_line1 ?? resident?.address_line1 ?? null,
      street_name: body.street_name ?? resident?.street_name ?? null,
      area: body.area ?? resident?.area ?? null,
      city: body.city ?? resident?.city ?? null,
      district: body.district ?? resident?.district ?? null,
      state: body.state ?? resident?.state ?? null,
      pincode: body.pincode ?? resident?.pincode ?? null,

      // ID, Blood Group & Work/Education
      aadhar_number: body.aadhar_number ?? resident?.aadhar_number ?? null,
      aadhar_front_image: body.aadhar_front_image ?? resident?.aadhar_front_image ?? null,
      aadhar_back_image: body.aadhar_back_image ?? resident?.aadhar_back_image ?? null,
      blood_group: body.blood_group ?? resident?.blood_group ?? null,
      reason_for_stay: reasonForStay,
      work_college_id_image: body.work_college_id_image ?? resident?.work_college_id_image ?? null,
      institution_or_company: institutionOrCompany,
      course_or_designation: body.course_or_designation ?? resident?.course_or_designation ?? null,
      year_or_department: body.year_or_department ?? resident?.year_or_department ?? null,
      institution_company_address: body.institution_company_address ?? resident?.institution_company_address ?? null,
      company_contact_number: body.company_contact_number ?? resident?.company_contact_number ?? null,
      occupation: inferredOccupation,
      company_name: body.company_name ?? (inferredOccupation === "WORKING" ? institutionOrCompany : resident?.company_name) ?? null,
      college_name: body.college_name ?? (inferredOccupation === "STUDYING" ? institutionOrCompany : resident?.college_name) ?? null,

      // Two Wheeler
      has_two_wheeler: body.has_two_wheeler !== undefined
        ? parseBooleanFlag(body.has_two_wheeler, false)
        : (resident?.has_two_wheeler ?? false),
      bike_number: body.bike_number ?? resident?.bike_number ?? null,
      bike_image: body.bike_image ?? resident?.bike_image ?? null,

      // Declaration & Rules
      declaration_accepted: body.declaration_accepted !== undefined
        ? parseBooleanFlag(body.declaration_accepted, false)
        : (resident?.declaration_accepted ?? false),
      rules_accepted: body.rules_accepted !== undefined
        ? parseBooleanFlag(body.rules_accepted, false)
        : (resident?.rules_accepted ?? false),
      declaration_date: body.declaration_date ?? resident?.declaration_date ?? null,

      hostel_id: body.hostel_id ?? resident?.hostel_id ?? null,
      status: "ACTIVE"
    };

    let created = false;
    if (resident) {
      await resident.update(payload);
    } else {
      resident = await User.create({
        ...payload,
        role: "USER",
        password: null,
        is_phone_verified: false
      });
      created = true;
    }

    if (normalizedBlock && normalizedRoom) {
      await refreshRoomStatus(normalizedBlock, normalizedRoom);
    }

    return res.status(created ? 201 : 200).json({
      success: true,
      message: created ? "Resident created from Google Form" : "Resident updated from Google Form",
      data: {
        id: resident.id,
        name: resident.name,
        email: resident.email,
        phone: resident.phone,
        block_number: resident.block_number,
        room_number: resident.room_number
      }
    });
  } catch (err) {
    console.error("Google Form sync error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
