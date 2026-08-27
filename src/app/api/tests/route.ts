import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(req:NextRequest){const status=req.nextUrl.searchParams.get('status');return NextResponse.json({data:await prisma.testExecution.findMany({where:status?{status:status as never}:undefined,include:{testCase:true},orderBy:{executedAt:'desc'},take:100})});}
export async function PATCH(req:Request){const {id,status}=await req.json() as {id?:string;status?:string};if(!id||!status)return NextResponse.json({error:{code:'VALIDATION_ERROR',message:'id and status required'}},{status:400});return NextResponse.json({data:await prisma.testExecution.update({where:{id},data:{status:status as never}})});}
