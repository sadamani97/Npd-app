// models/user.model.js
import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

export const User = sequelize.define("User", {
  name: DataTypes.STRING,
  phone: DataTypes.STRING,
  email: DataTypes.STRING,
  block_number: DataTypes.STRING,
  floor_number: DataTypes.STRING,
  room_number: DataTypes.STRING,
  room_type: {
    type: DataTypes.ENUM("SINGLE_SHARE", "DOUBLE_SHARE", "TRIPLE_SHARE", "FOUR_SHARE", "FIVE_SHARE", "SIX_SHARE"),
    defaultValue: "DOUBLE_SHARE"
  },
  ac_status: {
    type: DataTypes.ENUM("AC", "NON_AC"),
    defaultValue: "NON_AC"
  },
  father_name: DataTypes.STRING,
  father_phone: DataTypes.STRING,
  mother_name: DataTypes.STRING,
  emergency_name: DataTypes.STRING,
  emergency_phone: DataTypes.STRING,
  guardian_name: DataTypes.STRING,
  guardian_phone: DataTypes.STRING,
  occupation: DataTypes.ENUM("WORKING", "STUDYING"),
  company_name: DataTypes.STRING,
  college_name: DataTypes.STRING,
  password: {
    type: DataTypes.STRING,
    allowNull: true,
    comment: "Deprecated - Use OTP instead"
  },
  is_phone_verified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: "Whether phone number has been verified via OTP"
  },
  role: {
    type: DataTypes.ENUM("SUPER_ADMIN", "HOSTEL_ADMIN", "ADMIN", "USER"),
    defaultValue: "USER"
  },
  hostel_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: "Hostel this user belongs to (null for SUPER_ADMIN)"
  },
  is_hostel_admin: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: "Quick flag to identify hostel admins"
  },
  status: {
    type: DataTypes.ENUM("ACTIVE", "VACATED"),
    defaultValue: "ACTIVE"
  },
  join_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  rent_amount: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  electricity_charges: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  total_charges: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00
  },
  electricity_meter_number: DataTypes.STRING,
  photo: {
    type: DataTypes.TEXT("long"),
    allowNull: true,
    comment: "Base64 encoded photo or Google Drive URL"
  },
  // Google Form 8-Page Application Fields
  application_number: DataTypes.STRING,
  application_datetime: DataTypes.STRING,
  date_of_birth: DataTypes.STRING,
  marital_status: DataTypes.STRING,
  whatsapp_number: DataTypes.STRING,
  address_line1: DataTypes.STRING,
  street_name: DataTypes.STRING,
  area: DataTypes.STRING,
  city: DataTypes.STRING,
  district: DataTypes.STRING,
  state: DataTypes.STRING,
  pincode: DataTypes.STRING,
  aadhar_number: DataTypes.STRING,
  aadhar_front_image: DataTypes.TEXT("long"),
  aadhar_back_image: DataTypes.TEXT("long"),
  blood_group: DataTypes.STRING,
  reason_for_stay: DataTypes.STRING,
  work_college_id_image: DataTypes.TEXT("long"),
  institution_or_company: DataTypes.STRING,
  course_or_designation: DataTypes.STRING,
  year_or_department: DataTypes.STRING,
  institution_company_address: DataTypes.TEXT,
  company_contact_number: DataTypes.STRING,
  has_two_wheeler: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  bike_number: DataTypes.STRING,
  bike_image: DataTypes.TEXT("long"),
  expected_duration_of_stay: DataTypes.STRING,
  declaration_accepted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  rules_accepted: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  declaration_date: DataTypes.STRING
});