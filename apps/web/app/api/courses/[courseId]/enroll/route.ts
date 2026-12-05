import { NextResponse } from "next/server";

import { countUserCourseEnrollments } from "@/lib/career/enrollments";
import { processEnrollmentMilestone } from "@/lib/career/milestones";
import { enrollUserInCourse } from "@/lib/courses/enroll-user";
import { paymentPausedResponse } from "@/lib/payment/payment-paused";
import { createSupabaseRouteHandlerClient } from "@/lib/route-handler-supabase";
import { UuidPathSchema, zodErrorResponse } from "@/lib/security/api-body-schemas";

type Params = { params: Promise<{ courseId: string }> };

export async function POST(req: Request, { params }: Params) {
  const { courseId: rawCourseId } = await params;
  const courseIdParsed = UuidPathSchema.safeParse(rawCourseId);
  if (!courseIdParsed.success) {
    return zodErrorResponse(courseIdParsed.error, 404);
  }
  const courseId = courseIdParsed.data;
  const client = await createSupabaseRouteHandlerClient();
  if (!client.ok) {
    return NextResponse.json({ error: client.message }, { status: client.status });
  }

  const {
    data: { user },
  } = await client.supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Войдите, чтобы записаться на курс." }, { status: 401 });
  }

  const { data: course, error: courseErr } = await client.supabase
    .from("courses")
    .select("id, title, status, price_rub")
    .eq("id", courseId)
    .maybeSingle();

  if (courseErr || !course || course.status !== "published") {
    return NextResponse.json({ error: "Курс недоступен." }, { status: 404 });
  }

  const beforeCount = await countUserCourseEnrollments(client.supabase, user.id);
  const priceRub = course.price_rub as number;

  if (priceRub > 0) {
    return paymentPausedResponse();
  }

  const enrolled = await enrollUserInCourse(client.supabase, {
    userId: user.id,
    courseId,
    amountRub: 0,
  });

  if (!enrolled.ok) {
    return NextResponse.json({ error: enrolled.error }, { status: 400 });
  }

  const career = await processEnrollmentMilestone({
    supabase: client.supabase,
    userId: user.id,
    email: user.email ?? null,
    courseTitle: course.title as string,
    beforeEnrollmentCount: beforeCount,
    req,
  });

  return NextResponse.json({
    ok: true,
    requiresPayment: false,
    enrollmentId: enrolled.enrollmentId,
    career,
  });
}
