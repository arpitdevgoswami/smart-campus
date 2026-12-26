import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEPARTMENTS = [
  { code: "CSE", name: "Computer Science & Engineering" },
  { code: "ECE", name: "Electronics & Communication Engineering" },
  { code: "ME",  name: "Mechanical Engineering" },
  { code: "CE",  name: "Civil Engineering" },
  { code: "EE",  name: "Electrical Engineering" },
  { code: "IT",  name: "Information Technology" },
  { code: "MBA", name: "Business Administration" },
  { code: "BSC", name: "Basic Sciences" },
];

const DESIGNATIONS = ["Professor", "Associate Professor", "Assistant Professor"];
const TICKET_CATEGORIES = ["MAINTENANCE", "IT", "CLEANING", "SAFETY", "OTHER"];
const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const TICKET_SLA: Record<string, number> = { CRITICAL: 4, HIGH: 12, MEDIUM: 24, LOW: 72 };
const TICKET_TITLES = [
  "AC not working", "Projector faulty", "Wi-Fi down", "Leaking tap",
  "Broken chair", "Light flickering", "Door lock issue", "Broken window",
  "Computer won't boot", "Printer jammed", "Fan noisy", "Water cooler leak",
];
const LOCATIONS = ["Block A", "Block B", "Block C", "Library", "Hostel"];
const FIRST = ["Amit","Priya","Rahul","Sneha","Vikram","Anjali","Rohit","Neha","Sanjay","Kavita","Ravi","Pooja","Manish","Divya","Arjun","Meera","Karan","Tina","Suresh","Anita"];
const LAST = ["Sharma","Patel","Kumar","Verma","Singh","Gupta","Reddy","Iyer","Nair","Desai","Joshi","Chopra","Mehta","Kapoor","Rao"];

const randInt = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(9, 0, 0, 0); return d; };
const hoursAgo = (n: number) => { const d = new Date(); d.setHours(d.getHours() - n); return d; };

async function main() {
  console.log("Starting seed...");

  // Clear (FK order)
  await prisma.attendance.deleteMany();
  await prisma.fee.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.kpiSnapshot.deleteMany();
  await prisma.kpiDefinition.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.course.deleteMany();
  await prisma.student.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const facultyHash = await bcrypt.hash("Faculty@123", 10);
  const studentHash = await bcrypt.hash("Student@123", 10);
  const maintHash = await bcrypt.hash("Maint@123", 10);

  // Departments
  const depts = await Promise.all(DEPARTMENTS.map((d) => prisma.department.create({ data: d })));
  console.log(`✓ ${depts.length} departments`);

  // Admin
  const admin = await prisma.user.create({
    data: { email: "admin@campus.edu", name: "System Administrator", password: adminHash, role: "ADMIN" },
  });
  console.log("✓ admin");

  // Maintenance user (new for facility pivot)
  await prisma.user.create({
    data: { email: "maintenance@campus.edu", name: "Maintenance Staff", password: maintHash, role: "MAINTENANCE" },
  });
  console.log("✓ maintenance user");

  // Faculty: 5 per dept = 40 + demo
  const facultyList: any[] = [];
  for (let i = 0; i < depts.length; i++) {
    const dept = depts[i];
    for (let j = 0; j < 5; j++) {
      const fn = FIRST[(i * 5 + j) % FIRST.length];
      const ln = LAST[(i * 5 + j) % LAST.length];
      const user = await prisma.user.create({
        data: { email: `faculty${i}${j}@campus.edu`, name: `${fn} ${ln}`, password: facultyHash, role: "FACULTY" },
      });
      const fac = await prisma.faculty.create({
        data: {
          employeeId: `EMP${String(i * 5 + j + 1).padStart(4, "0")}`,
          userId: user.id,
          departmentId: dept.id,
          designation: pick(DESIGNATIONS),
          phone: `9${randInt(100000000, 999999999)}`,
        },
      });
      facultyList.push(fac);
    }
  }
  const demoFacUser = await prisma.user.create({
    data: { email: "faculty@campus.edu", name: "Demo Faculty", password: facultyHash, role: "FACULTY" },
  });
  const demoFaculty = await prisma.faculty.create({
    data: { employeeId: "EMP0000", userId: demoFacUser.id, departmentId: depts[0].id, designation: "Professor", phone: "9000000000" },
  });
  console.log(`✓ ${facultyList.length + 1} faculty`);

  // Students: 62 per dept = 496 + demo
  const students: any[] = [];
  let counter = 1;
  for (let i = 0; i < depts.length; i++) {
    const dept = depts[i];
    for (let j = 0; j < 62; j++) {
      const fn = FIRST[j % FIRST.length];
      const ln = LAST[(i * 7 + j) % LAST.length];
      const user = await prisma.user.create({
        data: { email: `student${counter}@campus.edu`, name: `${fn} ${ln}`, password: studentHash, role: "STUDENT" },
      });
      const st = await prisma.student.create({
        data: {
          rollNumber: `${dept.code}${String(counter).padStart(4, "0")}`,
          userId: user.id,
          departmentId: dept.id,
          semester: randInt(1, 8),
          batchYear: 2022 + randInt(0, 2),
          phone: `9${randInt(100000000, 999999999)}`,
          guardianName: `Guardian of ${fn}`,
          guardianPhone: `9${randInt(100000000, 999999999)}`,
          status: "ACTIVE",
        },
      });
      students.push(st);
      counter++;
    }
  }
  const demoStudentUser = await prisma.user.create({
    data: { email: "student@campus.edu", name: "Demo Student", password: studentHash, role: "STUDENT" },
  });
  const demoStudent = await prisma.student.create({
    data: {
      rollNumber: "DEMO0001", userId: demoStudentUser.id, departmentId: depts[0].id,
      semester: 4, batchYear: 2023, phone: "9000000000",
      guardianName: "Demo Parent", guardianPhone: "9000000001", status: "ACTIVE",
    },
  });
  students.push(demoStudent);
  console.log(`✓ ${students.length} students`);

  // Courses: 5 per dept = 40
  const COURSE_NAMES = ["Data Structures","Algorithms","Operating Systems","Database Systems","Computer Networks"];
  const courses: any[] = [];
  for (let i = 0; i < depts.length; i++) {
    const dept = depts[i];
    const deptFac = facultyList.filter((f) => f.departmentId === dept.id);
    for (let j = 0; j < 5; j++) {
      courses.push(await prisma.course.create({
        data: {
          code: `${dept.code}${j + 1}01`,
          name: COURSE_NAMES[j],
          departmentId: dept.id,
          facultyId: deptFac[j % deptFac.length]?.id,
          semester: randInt(1, 8),
          credits: randInt(2, 4),
        },
      }));
    }
  }
  console.log(`✓ ${courses.length} courses`);

  // Demo faculty gets 2 CSE courses (for attendance marking — hidden but keeps code working)
  const demoCourses = courses.filter((c) => c.departmentId === depts[0].id).slice(0, 2);
  for (const c of demoCourses) {
    await prisma.course.update({ where: { id: c.id }, data: { facultyId: demoFaculty.id } });
    c.facultyId = demoFaculty.id;
  }
  console.log(`✓ demo faculty assigned ${demoCourses.length} CSE courses`);

  // Enrollments
  const enrollments: any[] = [];
  for (const st of students) {
    const deptCourses = courses.filter((c) => c.departmentId === st.departmentId);
    const shuffled = [...deptCourses].sort(() => Math.random() - 0.5);
    const n = randInt(4, 5);
    for (let k = 0; k < n && k < shuffled.length; k++) {
      enrollments.push({ studentId: st.id, courseId: shuffled[k].id });
    }
  }
  await prisma.enrollment.createMany({ data: enrollments });
  console.log(`✓ ${enrollments.length} enrollments`);

  // Attendance (30 weekdays per enrollment)
  console.log("Generating attendance (this takes ~20-40 sec)...");
  const weekdays: Date[] = [];
  for (let i = 0; i < 45 && weekdays.length < 30; i++) {
    const d = daysAgo(i);
    if (d.getDay() !== 0 && d.getDay() !== 6) weekdays.push(d);
  }
  const rateByStudent = new Map<string, number>();
  for (const st of students) {
    rateByStudent.set(st.id, Math.random() < 0.1 ? randInt(45, 72) : randInt(78, 95));
  }
  const attRecords: any[] = [];
  for (const e of enrollments) {
    const rate = rateByStudent.get(e.studentId) ?? 85;
    for (const date of weekdays) {
      const roll = Math.random() * 100;
      const status = roll < rate ? "PRESENT" : roll < rate + 3 ? "LATE" : "ABSENT";
      attRecords.push({ studentId: e.studentId, courseId: e.courseId, date, status, markedBy: null });
    }
  }
  console.log(`  total to insert: ${attRecords.length}`);
  const CHUNK = 5000;
  for (let i = 0; i < attRecords.length; i += CHUNK) {
    await prisma.attendance.createMany({ data: attRecords.slice(i, i + CHUNK) });
  }
  console.log(`✓ attendance`);

  // Fees
  const fees = students.slice(0, 250).map((st) => {
    const total = randInt(25000, 80000);
    const roll = Math.random();
    let paid = 0, status = "PENDING";
    if (roll < 0.55) { paid = total; status = "PAID"; }
    else if (roll < 0.75) { paid = Math.floor((total * randInt(30, 70)) / 100); status = "PARTIAL"; }
    else if (roll < 0.9) { status = "PENDING"; }
    else { status = "OVERDUE"; }
    return {
      studentId: st.id, semester: st.semester, totalAmount: total, paidAmount: paid,
      dueDate: daysAgo(randInt(-30, 30)), status,
    };
  });
  await prisma.fee.createMany({ data: fees });
  console.log(`✓ ${fees.length} fees`);

  // ================ ASSET HIERARCHY (NEW) ================
  console.log("Building asset hierarchy...");
  const BUILDINGS = [
    { name: "Block A", location: "North Campus" },
    { name: "Block B", location: "North Campus" },
    { name: "Block C", location: "East Campus" },
    { name: "Library", location: "Central Campus" },
    { name: "Hostel", location: "South Campus" },
  ];
  const EQUIP_NAMES = ["Projector", "AC Unit", "Smart Board", "Desktop Computer", "Printer", "Water Cooler"];

  let buildingCount = 0, floorCount = 0, roomCount = 0, equipCount = 0;

  for (const b of BUILDINGS) {
    const building = await prisma.asset.create({
      data: { name: b.name, type: "BUILDING", location: b.location, condition: "GOOD", status: "ACTIVE" },
    });
    buildingCount++;

    for (let f = 1; f <= 4; f++) {
      const floor = await prisma.asset.create({
        data: { name: `${b.name} - Floor ${f}`, type: "FLOOR", location: b.location, parentId: building.id, condition: "GOOD", status: "ACTIVE" },
      });
      floorCount++;

      for (let r = 1; r <= 5; r++) {
        const isLab = Math.random() < 0.4;
        const type = isLab ? "LAB" : "ROOM";
        const roomName = isLab ? `Lab ${b.name}-F${f}-${r}` : `Room ${b.name}-F${f}-${r}`;
        const cond = Math.random() < 0.7 ? "GOOD" : Math.random() < 0.7 ? "FAIR" : "POOR";
        const room = await prisma.asset.create({
          data: {
            name: roomName,
            type,
            location: `${b.name}, Floor ${f}`,
            parentId: floor.id,
            condition: cond,
            capacity: isLab ? randInt(25, 60) : randInt(40, 100),
            equipmentTags: isLab ? "projector,computers,ac" : "projector,desks,ac",
            status: "ACTIVE",
          },
        });
        roomCount++;

        const eqCount = isLab ? randInt(2, 4) : randInt(0, 2);
        for (let e = 0; e < eqCount; e++) {
          const eqName = EQUIP_NAMES[randInt(0, EQUIP_NAMES.length - 1)];
          await prisma.asset.create({
            data: {
              name: `${eqName} #${e + 1}`,
              type: "EQUIPMENT",
              location: `${b.name}, Floor ${f}, ${roomName}`,
              parentId: room.id,
              condition: Math.random() < 0.55 ? "GOOD" : Math.random() < 0.6 ? "FAIR" : "POOR",
              status: Math.random() < 0.06 ? "MAINTENANCE" : "ACTIVE",
              purchaseDate: daysAgo(randInt(180, 1500)),
              warrantyEnd: daysAgo(randInt(-500, 700)),
            },
          });
          equipCount++;
        }
      }
    }
  }
  console.log(`✓ ${buildingCount} buildings, ${floorCount} floors, ${roomCount} rooms/labs, ${equipCount} equipment (${buildingCount + floorCount + roomCount + equipCount} total)`);

  // Tickets — link to leaf assets (equipment + rooms/labs)
  const leafAssets = await prisma.asset.findMany({
    where: { type: { in: ["EQUIPMENT", "ROOM", "LAB"] } },
    select: { id: true, name: true },
  });

  const tickets: any[] = [];
  for (let i = 0; i < 300; i++) {
    const priority = pick(TICKET_PRIORITIES);
    const createdAt = hoursAgo(randInt(1, 24 * 30));
    const isResolved = Math.random() < 0.6;
    let status: string, assignedAt: Date | null, resolvedAt: Date | null;
    if (isResolved) {
      assignedAt = new Date(createdAt.getTime() + randInt(1, 6) * 3600 * 1000);
      resolvedAt = new Date(createdAt.getTime() + randInt(2, 72) * 3600 * 1000);
      status = Math.random() < 0.7 ? "RESOLVED" : "CLOSED";
    } else {
      const roll = Math.random();
      if (roll < 0.3) { status = "OPEN"; assignedAt = null; resolvedAt = null; }
      else if (roll < 0.6) { status = "ASSIGNED"; assignedAt = new Date(createdAt.getTime() + randInt(1, 4) * 3600 * 1000); resolvedAt = null; }
      else { status = "IN_PROGRESS"; assignedAt = new Date(createdAt.getTime() + randInt(1, 4) * 3600 * 1000); resolvedAt = null; }
    }
    const assignedToId = status !== "OPEN" ? facultyList[randInt(0, facultyList.length - 1)].userId : null;
    const creator = students[randInt(0, students.length - 1)].userId;
    const linkedAsset = Math.random() < 0.75 ? leafAssets[randInt(0, leafAssets.length - 1)] : null;
    tickets.push({
      title: pick(TICKET_TITLES),
      description: "Reported via campus portal.",
      category: pick(TICKET_CATEGORIES),
      priority,
      status,
      location: linkedAsset ? linkedAsset.name : pick(LOCATIONS),
      assetId: linkedAsset?.id || null,
      createdById: creator,
      assignedToId,
      createdAt,
      assignedAt,
      resolvedAt,
      slaHours: TICKET_SLA[priority],
    });
  }
  await prisma.ticket.createMany({ data: tickets });
  console.log(`✓ ${tickets.length} tickets`);

  // Announcements (kept for future)
  const anns = Array.from({ length: 10 }, () => ({
    title: pick(["Exam schedule","Holiday notice","New course","Library update","Sports event","Placement drive"]),
    content: "Please check the portal for details.",
    targetRole: pick([null, "STUDENT", "FACULTY"]),
    priority: pick(["NORMAL","NORMAL","HIGH","URGENT"]),
    createdById: admin.id,
    createdAt: daysAgo(randInt(0, 30)),
  }));
  await prisma.announcement.createMany({ data: anns });
  console.log(`✓ ${anns.length} announcements`);

  // KPI Definitions (will be re-seeded later during KPI Engine v2 — kept for now)
  const kpiDefs = [
    { key: "attendance_rate", name: "Campus Attendance Rate", category: "ACADEMIC", formula: "PRESENT / TOTAL * 100", unit: "%", amberThreshold: 80, redThreshold: 70, ownerRole: "ADMIN" },
    { key: "at_risk_students", name: "At-Risk Students", category: "ACADEMIC", formula: "COUNT(attendance < 75%)", unit: "count", amberThreshold: 30, redThreshold: 60, ownerRole: "ADMIN" },
    { key: "fee_collection_rate", name: "Fee Collection Rate", category: "FINANCE", formula: "SUM(paid) / SUM(total) * 100", unit: "%", amberThreshold: 75, redThreshold: 60, ownerRole: "ADMIN" },
    { key: "open_critical_tickets", name: "Open Critical Tickets", category: "OPERATIONS", formula: "COUNT(priority=CRITICAL, unresolved)", unit: "count", amberThreshold: 3, redThreshold: 8, ownerRole: "ADMIN" },
    { key: "sla_compliance", name: "SLA Compliance", category: "OPERATIONS", formula: "WITHIN_SLA / RESOLVED * 100", unit: "%", amberThreshold: 85, redThreshold: 70, ownerRole: "ADMIN" },
    { key: "campus_health_score", name: "Campus Health Score", category: "ENGAGEMENT", formula: "WEIGHTED(attendance, fees, ops)", unit: "score", amberThreshold: 70, redThreshold: 55, ownerRole: "ADMIN" },
  ];
  for (const k of kpiDefs) {
    await prisma.kpiDefinition.create({
      data: { ...k, visibility: "ALL", refreshFreq: "DAILY", isActive: true },
    });
  }
  console.log(`✓ ${kpiDefs.length} KPI definitions (will re-seed for facility KPIs later)`);

  console.log("\n✅ Seed complete!");
  console.log(`Summary: ${depts.length} depts · ${students.length} students · ${buildingCount + floorCount + roomCount + equipCount} assets · ${tickets.length} tickets`);
  console.log(`Demo accounts: admin@campus.edu / Admin@123 · faculty@campus.edu / Faculty@123 · student@campus.edu / Student@123 · maintenance@campus.edu / Maint@123`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });