export interface ApplicationRiskEvaluation {
	id: string;
	type: string;
	amount: number;
	term: number;
	interestRate: number;
	baseSalary: number;
	activeApplications: ActiveApplication[];
}

interface ActiveApplication {
	amount: number;
	term: number;
	interestRate: number;
}