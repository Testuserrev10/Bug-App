import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(){const user=await prisma.user.findFirst();const data=user?await prisma.notification.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:20}):[];return NextResponse.json({data});}
export async function PATCH(){const user=await prisma.user.findFirst();if(user)await prisma.notification.updateMany({where:{userId:user.id},data:{read:true}});return NextResponse.json({ok:true});}
