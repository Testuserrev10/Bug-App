import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(){return NextResponse.json({data:await prisma.activityLog.findMany({include:{user:true},orderBy:{createdAt:"desc"},take:100})});}
