import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import dayjs from "dayjs";

const prisma = new PrismaClient();

async function main() {
  console.log("[seed] clearing existing demo data…");
  // Order matters for FK constraints
  await prisma.grade.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.feePayment.deleteMany();
  await prisma.feeStructure.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.timetableSlot.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.student.deleteMany();
  await prisma.parent.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.schoolClass.deleteMany();
  await prisma.user.deleteMany();

  const hash = (p) => bcrypt.hash(p, 10);

  console.log("[seed] creating users…");
  const admin = await prisma.user.create({
    data: {
      email: "admin@adhigam.local",
      passwordHash: await hash("admin123"),
      name: "School Admin",
      role: "ADMIN",
    },
  });

  // Teachers
  const t1User = await prisma.user.create({
    data: {
      email: "teacher1@adhigam.local",
      passwordHash: await hash("teacher123"),
      name: "Anita Sharma",
      role: "TEACHER",
    },
  });
  const t2User = await prisma.user.create({
    data: {
      email: "teacher2@adhigam.local",
      passwordHash: await hash("teacher123"),
      name: "Rahul Mehta",
      role: "TEACHER",
    },
  });
  const teacher1 = await prisma.teacher.create({
    data: { userId: t1User.id, employeeCode: "T-001", qualification: "M.Sc. Mathematics" },
  });
  const teacher2 = await prisma.teacher.create({
    data: { userId: t2User.id, employeeCode: "T-002", qualification: "M.A. English" },
  });

  // Class
  const class8A = await prisma.schoolClass.create({
    data: {
      name: "Grade 8",
      section: "A",
      academicYear: "2025-2026",
      classTeacherId: teacher1.id,
    },
  });

  // Subjects
  const math = await prisma.subject.create({
    data: {
      name: "Mathematics",
      code: "MATH-8",
      classId: class8A.id,
      teachers: { connect: { id: teacher1.id } },
    },
  });
  const english = await prisma.subject.create({
    data: {
      name: "English",
      code: "ENG-8",
      classId: class8A.id,
      teachers: { connect: { id: teacher2.id } },
    },
  });

  // Parent + students
  const parentUser = await prisma.user.create({
    data: {
      email: "parent1@adhigam.local",
      passwordHash: await hash("parent123"),
      name: "Mr. Gupta",
      role: "PARENT",
    },
  });
  const parent1 = await prisma.parent.create({
    data: { userId: parentUser.id, relation: "Father", occupation: "Engineer" },
  });

  const studentData = [
    { email: "student1@adhigam.local", name: "Aditya Gupta", admissionNo: "A-1001", rollNo: "1" },
    { email: "student2@adhigam.local", name: "Priya Singh", admissionNo: "A-1002", rollNo: "2" },
    { email: "student3@adhigam.local", name: "Karan Verma", admissionNo: "A-1003", rollNo: "3" },
  ];
  const students = [];
  for (const s of studentData) {
    const u = await prisma.user.create({
      data: {
        email: s.email,
        passwordHash: await hash("student123"),
        name: s.name,
        role: "STUDENT",
      },
    });
    const st = await prisma.student.create({
      data: {
        userId: u.id,
        admissionNo: s.admissionNo,
        rollNo: s.rollNo,
        classId: class8A.id,
        parentId: s.admissionNo === "A-1001" ? parent1.id : null,
      },
    });
    students.push(st);
  }

  // Timetable — a couple of slots
  await prisma.timetableSlot.createMany({
    data: [
      { classId: class8A.id, subjectId: math.id, teacherId: teacher1.id, day: "MON", startTime: "09:00", endTime: "09:45", room: "R-101" },
      { classId: class8A.id, subjectId: english.id, teacherId: teacher2.id, day: "MON", startTime: "10:00", endTime: "10:45", room: "R-101" },
      { classId: class8A.id, subjectId: math.id, teacherId: teacher1.id, day: "TUE", startTime: "09:00", endTime: "09:45", room: "R-101" },
    ],
  });

  // Attendance — last 5 days, random
  const statuses = ["PRESENT", "PRESENT", "PRESENT", "ABSENT", "LATE"];
  for (let d = 0; d < 5; d++) {
    const day = dayjs().subtract(d, "day").startOf("day").toDate();
    for (const st of students) {
      await prisma.attendance.create({
        data: {
          studentId: st.id,
          classId: class8A.id,
          date: day,
          status: statuses[Math.floor(Math.random() * statuses.length)],
          markedById: teacher1.id,
        },
      });
    }
  }

  // Exam + grades
  const exam = await prisma.exam.create({
    data: {
      title: "Unit Test 1 - Math",
      classId: class8A.id,
      subjectId: math.id,
      totalMarks: 50,
      passMarks: 20,
      examDate: dayjs().add(7, "day").toDate(),
      authorId: teacher1.id,
    },
  });
  for (const st of students) {
    await prisma.grade.create({
      data: {
        examId: exam.id,
        studentId: st.id,
        marks: 25 + Math.floor(Math.random() * 25),
      },
    });
  }

  // Fee structure + sample payment
  const feeT1 = await prisma.feeStructure.create({
    data: {
      classId: class8A.id,
      label: "Term 1 Tuition",
      amount: 15000,
      dueDate: dayjs().add(15, "day").toDate(),
    },
  });
  await prisma.feePayment.create({
    data: {
      studentId: students[0].id,
      feeStructureId: feeT1.id,
      amountPaid: 15000,
      status: "PAID",
      method: "upi",
      paidOn: new Date(),
    },
  });
  await prisma.feePayment.create({
    data: {
      studentId: students[1].id,
      feeStructureId: feeT1.id,
      amountPaid: 0,
      status: "PENDING",
    },
  });
  await prisma.feePayment.create({
    data: {
      studentId: students[2].id,
      feeStructureId: feeT1.id,
      amountPaid: 7500,
      status: "PARTIAL",
      method: "cash",
      paidOn: new Date(),
    },
  });

  // Second class (no students) to show the Classes grid with variety
  await prisma.schoolClass.create({
    data: {
      name: "Grade 7",
      section: "B",
      academicYear: "2025-2026",
      classTeacherId: teacher2.id,
    },
  });

  // Announcement
  await prisma.announcement.create({
    data: {
      title: "Welcome to Adhigam!",
      body: "The new school portal is live. Please update your profile photos and check the timetable.",
      audience: "ALL",
      authorId: admin.id,
    },
  });

  console.log("[seed] done.");
  console.log("  Admin:    admin@adhigam.local / admin123");
  console.log("  Teacher:  teacher1@adhigam.local / teacher123");
  console.log("  Student:  student1@adhigam.local / student123");
  console.log("  Parent:   parent1@adhigam.local / parent123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
