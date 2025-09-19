import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class B2BTransactionDto {
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  remarks: string;
}