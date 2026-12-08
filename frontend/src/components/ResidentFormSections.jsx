import React from "react";
import { Input, Select } from "./ui";

export const DEFAULT_RESIDENT_FORM = {
  application_number: "",
  application_datetime: "",
  name: "",
  date_of_birth: "",
  marital_status: "",
  phone: "",
  whatsapp_number: "",
  email: "",
  password: "",
  father_name: "",
  father_phone: "",
  mother_name: "",
  guardian_name: "",
  guardian_phone: "",
  emergency_name: "",
  emergency_phone: "",
  address_line1: "",
  street_name: "",
  area: "",
  city: "",
  district: "",
  state: "",
  pincode: "",
  aadhar_number: "",
  aadhar_front_image: null,
  aadhar_back_image: null,
  blood_group: "",
  reason_for_stay: "",
  work_college_id_image: null,
  occupation: "STUDYING",
  institution_or_company: "",
  company_name: "",
  college_name: "",
  course_or_designation: "",
  year_or_department: "",
  institution_company_address: "",
  company_contact_number: "",
  has_two_wheeler: false,
  bike_number: "",
  bike_image: null,
  block_number: "",
  room_number: "",
  room_type: "DOUBLE_SHARE",
  ac_status: "NON_AC",
  expected_duration_of_stay: "",
  electricity_meter_reading: "",
  photo: null,
  declaration_accepted: false,
  rules_accepted: false,
  declaration_date: ""
};

export const mapResidentToForm = (resident, initialReading = "") => ({
  ...DEFAULT_RESIDENT_FORM,
  application_number: resident.application_number || "",
  application_datetime: resident.application_datetime || "",
  name: resident.name || "",
  date_of_birth: resident.date_of_birth || "",
  marital_status: resident.marital_status || "",
  phone: resident.phone || "",
  whatsapp_number: resident.whatsapp_number || "",
  email: resident.email || "",
  password: "",
  father_name: resident.father_name || "",
  father_phone: resident.father_phone || "",
  mother_name: resident.mother_name || "",
  guardian_name: resident.guardian_name || "",
  guardian_phone: resident.guardian_phone || "",
  emergency_name: resident.emergency_name || "",
  emergency_phone: resident.emergency_phone || "",
  address_line1: resident.address_line1 || "",
  street_name: resident.street_name || "",
  area: resident.area || "",
  city: resident.city || "",
  district: resident.district || "",
  state: resident.state || "",
  pincode: resident.pincode || "",
  aadhar_number: resident.aadhar_number || "",
  blood_group: resident.blood_group || "",
  reason_for_stay: resident.reason_for_stay || "",
  occupation: resident.occupation || "STUDYING",
  institution_or_company: resident.institution_or_company || resident.company_name || resident.college_name || "",
  company_name: resident.company_name || "",
  college_name: resident.college_name || "",
  course_or_designation: resident.course_or_designation || "",
  year_or_department: resident.year_or_department || "",
  institution_company_address: resident.institution_company_address || "",
  company_contact_number: resident.company_contact_number || "",
  has_two_wheeler: Boolean(resident.has_two_wheeler),
  bike_number: resident.bike_number || "",
  block_number: resident.block_number || "",
  room_number: resident.room_number || "",
  room_type: resident.room_type || "DOUBLE_SHARE",
  ac_status: resident.ac_status || "NON_AC",
  expected_duration_of_stay: resident.expected_duration_of_stay || "",
  electricity_meter_reading: initialReading,
  declaration_accepted: Boolean(resident.declaration_accepted),
  rules_accepted: Boolean(resident.rules_accepted),
  declaration_date: resident.declaration_date || ""
});

function ImagePreviewBox({ src, label }) {
  if (!src) return null;
  const isUrl = typeof src === "string" && /^https?:\/\//i.test(src);
  return (
    <div className="photo-preview" style={{ marginTop: "8px" }}>
      <div style={{ fontSize: "11px", fontWeight: 600, marginBottom: "4px", color: "#475569" }}>{label}</div>
      {isUrl ? (
        <a href={src} target="_blank" rel="noreferrer" style={{ color: "#0284c7", fontSize: "12px", textDecoration: "underline" }}>
          View Uploaded {label}
        </a>
      ) : (
        <img src={src} alt={label} style={{ maxWidth: "130px", maxHeight: "100px", borderRadius: "6px", border: "1px solid #cbd5e1" }} />
      )}
    </div>
  );
}

export default function ResidentFormSections({
  formData,
  onChange,
  previews = {},
  isEdit = false,
  gridClassName = "form-row"
}) {
  return (
    <>
      {/* 1. Application & Personal Details */}
      <fieldset>
        <legend>1. Application & Personal Details</legend>
        <div className={gridClassName}>
          <Input
            label="Application Number"
            type="text"
            name="application_number"
            value={formData.application_number}
            onChange={onChange}
            placeholder="e.g., APP-2026-001"
          />
          <Input
            label="Application Date & Time"
            type="text"
            name="application_datetime"
            value={formData.application_datetime}
            onChange={onChange}
            placeholder="DD/MM/YYYY HH:MM"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Full Name (as per Aadhaar) *"
            type="text"
            name="name"
            value={formData.name}
            onChange={onChange}
            required
            placeholder="Full name as per Aadhaar"
          />
          <Input
            label="Date of Birth"
            type="date"
            name="date_of_birth"
            value={formData.date_of_birth}
            onChange={onChange}
          />
        </div>

        <div className={gridClassName}>
          <Select label="Marital Status" name="marital_status" value={formData.marital_status} onChange={onChange}>
            <option value="">Select Status</option>
            <option value="Single">Single</option>
            <option value="Married">Married</option>
            <option value="Other">Other</option>
          </Select>

          <Input
            label="Passport Size Photo"
            type="file"
            name="photo"
            onChange={onChange}
            accept="image/*"
          />
        </div>
        <ImagePreviewBox src={previews.photo} label="Passport Photo" />
      </fieldset>

      {/* 2. Contact & Guardian Details */}
      <fieldset>
        <legend>2. Contact, Family & Local Guardian</legend>
        <div className={gridClassName}>
          <Input
            label="Phone Number *"
            type="tel"
            name="phone"
            value={formData.phone}
            onChange={onChange}
            required
            placeholder="10-digit phone number"
          />
          <Input
            label="WhatsApp Number"
            type="tel"
            name="whatsapp_number"
            value={formData.whatsapp_number}
            onChange={onChange}
            placeholder="WhatsApp number"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Email Address *"
            type="email"
            name="email"
            value={formData.email}
            onChange={onChange}
            required
            placeholder="Email address"
          />
          {!isEdit && (
            <Input
              label="Portal Password *"
              type="password"
              name="password"
              value={formData.password}
              onChange={onChange}
              required
              placeholder="Login password"
            />
          )}
        </div>

        <div className={gridClassName}>
          <Input
            label="Father's Name"
            type="text"
            name="father_name"
            value={formData.father_name}
            onChange={onChange}
            placeholder="Father's full name"
          />
          <Input
            label="Parent Phone Number"
            type="tel"
            name="father_phone"
            value={formData.father_phone}
            onChange={onChange}
            placeholder="Parent phone number"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Mother's Name"
            type="text"
            name="mother_name"
            value={formData.mother_name}
            onChange={onChange}
            placeholder="Mother's full name"
          />
          <Input
            label="Local Guardian Name"
            type="text"
            name="guardian_name"
            value={formData.guardian_name}
            onChange={onChange}
            placeholder="Local guardian name"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Local Guardian Number"
            type="tel"
            name="guardian_phone"
            value={formData.guardian_phone}
            onChange={onChange}
            placeholder="Local guardian phone"
          />
          <Input
            label="Emergency Contact Name"
            type="text"
            name="emergency_name"
            value={formData.emergency_name}
            onChange={onChange}
            placeholder="Emergency contact name"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Emergency Contact Phone"
            type="tel"
            name="emergency_phone"
            value={formData.emergency_phone}
            onChange={onChange}
            placeholder="Emergency contact phone"
          />
        </div>
      </fieldset>

      {/* 3. Permanent Address */}
      <fieldset>
        <legend>3. Permanent Address</legend>
        <div className={gridClassName}>
          <Input
            label="Plot No / Building / Flat / Block No"
            type="text"
            name="address_line1"
            value={formData.address_line1}
            onChange={onChange}
            placeholder="Plot No / Building / Flat Name"
          />
          <Input
            label="Street Name"
            type="text"
            name="street_name"
            value={formData.street_name}
            onChange={onChange}
            placeholder="Street name"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Area"
            type="text"
            name="area"
            value={formData.area}
            onChange={onChange}
            placeholder="Area / Locality"
          />
          <Input
            label="City / Town / Village"
            type="text"
            name="city"
            value={formData.city}
            onChange={onChange}
            placeholder="City / Town / Village"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="District"
            type="text"
            name="district"
            value={formData.district}
            onChange={onChange}
            placeholder="District"
          />
          <Input
            label="State"
            type="text"
            name="state"
            value={formData.state}
            onChange={onChange}
            placeholder="State"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Pincode"
            type="text"
            name="pincode"
            value={formData.pincode}
            onChange={onChange}
            placeholder="6-digit pincode"
          />
        </div>
      </fieldset>

      {/* 4. Aadhaar, Blood Group & Work/Education */}
      <fieldset>
        <legend>4. Aadhaar, Blood Group & Institution / Work</legend>
        <div className={gridClassName}>
          <Input
            label="Aadhaar Number"
            type="text"
            name="aadhar_number"
            value={formData.aadhar_number}
            onChange={onChange}
            placeholder="12-digit Aadhaar number"
          />
          <Select label="Blood Group" name="blood_group" value={formData.blood_group} onChange={onChange}>
            <option value="">Select Blood Group</option>
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
          </Select>
        </div>

        <div className={gridClassName}>
          <div>
            <Input
              label="Aadhaar Front Image"
              type="file"
              name="aadhar_front_image"
              onChange={onChange}
              accept="image/*"
            />
            <ImagePreviewBox src={previews.aadhar_front_image} label="Aadhaar Front" />
          </div>
          <div>
            <Input
              label="Aadhaar Back Image"
              type="file"
              name="aadhar_back_image"
              onChange={onChange}
              accept="image/*"
            />
            <ImagePreviewBox src={previews.aadhar_back_image} label="Aadhaar Back" />
          </div>
        </div>

        <div className={gridClassName}>
          <Select label="Reason for Stay" name="reason_for_stay" value={formData.reason_for_stay} onChange={onChange}>
            <option value="">Select Reason</option>
            <option value="Work">Work</option>
            <option value="Education">Education</option>
            <option value="Internship">Internship</option>
            <option value="Job Search">Job Search</option>
            <option value="Others">Others</option>
          </Select>

          <Select label="Occupation *" name="occupation" value={formData.occupation} onChange={onChange}>
            <option value="STUDYING">Studying</option>
            <option value="WORKING">Working</option>
          </Select>
        </div>

        <div className={gridClassName}>
          <Input
            label="Institution / Company Name"
            type="text"
            name="institution_or_company"
            value={formData.institution_or_company}
            onChange={onChange}
            placeholder="School / College / Company name"
          />
          <Input
            label="Course / Designation"
            type="text"
            name="course_or_designation"
            value={formData.course_or_designation}
            onChange={onChange}
            placeholder="Course or Job Designation"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Year of Study / Work Department"
            type="text"
            name="year_or_department"
            value={formData.year_or_department}
            onChange={onChange}
            placeholder="e.g., 3rd Year CSE / Engineering"
          />
          <Input
            label="Company / Institution Contact Number"
            type="tel"
            name="company_contact_number"
            value={formData.company_contact_number}
            onChange={onChange}
            placeholder="Contact number"
          />
        </div>

        <div className={gridClassName}>
          <Input
            label="Institution / Company Address"
            type="text"
            name="institution_company_address"
            value={formData.institution_company_address}
            onChange={onChange}
            placeholder="Full institution or company address"
          />
          <div>
            <Input
              label="School / College / Work ID (Optional)"
              type="file"
              name="work_college_id_image"
              onChange={onChange}
              accept="image/*"
            />
            <ImagePreviewBox src={previews.work_college_id_image} label="ID Card" />
          </div>
        </div>
      </fieldset>

      {/* 5. Two-Wheeler Details */}
      <fieldset>
        <legend>5. Two-Wheeler Details</legend>
        <div className={gridClassName}>
          <Select
            label="Do you own a two-wheeler?"
            name="has_two_wheeler"
            value={formData.has_two_wheeler ? "true" : "false"}
            onChange={(e) =>
              onChange({
                target: { name: "has_two_wheeler", value: e.target.value === "true", type: "boolean" }
              })
            }
          >
            <option value="false">No</option>
            <option value="true">Yes</option>
          </Select>

          {formData.has_two_wheeler && (
            <Input
              label="Bike Number Plate"
              type="text"
              name="bike_number"
              value={formData.bike_number}
              onChange={onChange}
              placeholder="e.g., TN09AB1234"
            />
          )}
        </div>

        {formData.has_two_wheeler && (
          <div>
            <Input
              label="Bike Image"
              type="file"
              name="bike_image"
              onChange={onChange}
              accept="image/*"
            />
            <ImagePreviewBox src={previews.bike_image} label="Bike Photo" />
          </div>
        )}
      </fieldset>

      {/* 6. Room & Stay Details */}
      <fieldset>
        <legend>6. Room & Stay Details</legend>
        <div className={gridClassName}>
          <Select
            label="Block Number"
            name="block_number"
            value={formData.block_number}
            onChange={onChange}
          >
            <option value="">Select Block</option>
            <option value="1">Block 1</option>
            <option value="2">Block 2</option>
          </Select>

          <Input
            label="Room Number"
            type="text"
            name="room_number"
            value={formData.room_number}
            onChange={onChange}
            placeholder="e.g., 101, 202"
          />
        </div>

        <div className={gridClassName}>
          <Select label="Room Type / Sharing *" name="room_type" value={formData.room_type} onChange={onChange} required>
            <option value="SINGLE_SHARE">1 Sharing (Single)</option>
            <option value="DOUBLE_SHARE">2 Sharing (Double)</option>
            <option value="TRIPLE_SHARE">3 Sharing (Triple)</option>
            <option value="FOUR_SHARE">4 Sharing (Four)</option>
            <option value="FIVE_SHARE">5 Sharing (Five)</option>
            <option value="SIX_SHARE">6 Sharing (Six)</option>
          </Select>

          <Select label="AC / Non-AC *" name="ac_status" value={formData.ac_status} onChange={onChange} required>
            <option value="NON_AC">Non-AC</option>
            <option value="AC">AC</option>
          </Select>
        </div>

        <div className={gridClassName}>
          <Input
            label="Expected Duration of Stay"
            type="text"
            name="expected_duration_of_stay"
            value={formData.expected_duration_of_stay}
            onChange={onChange}
            placeholder="e.g., 6 Months / 1 Year"
          />
          <Input
            label="Electricity Meter Reading"
            type="number"
            step="0.01"
            name="electricity_meter_reading"
            value={formData.electricity_meter_reading}
            onChange={onChange}
            placeholder="Initial/current meter reading"
          />
        </div>
      </fieldset>

      {/* 7. Declaration & Rules */}
      <fieldset>
        <legend>7. Declaration & Hostel Rules</legend>
        <div className={gridClassName}>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", cursor: "pointer" }}>
            <input
              type="checkbox"
              name="declaration_accepted"
              checked={Boolean(formData.declaration_accepted)}
              onChange={(e) =>
                onChange({
                  target: { name: "declaration_accepted", value: e.target.checked, type: "boolean" }
                })
              }
            />
            Declaration Accepted (All details provided are true)
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", cursor: "pointer" }}>
            <input
              type="checkbox"
              name="rules_accepted"
              checked={Boolean(formData.rules_accepted)}
              onChange={(e) =>
                onChange({
                  target: { name: "rules_accepted", value: e.target.checked, type: "boolean" }
                })
              }
            />
            Hostel Rules & Regulations Accepted
          </label>
        </div>

        <div className={gridClassName} style={{ marginTop: "10px" }}>
          <Input
            label="Declaration Date"
            type="date"
            name="declaration_date"
            value={formData.declaration_date}
            onChange={onChange}
          />
        </div>
      </fieldset>
    </>
  );
}
