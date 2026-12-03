import { Controller, Get, Render } from '@nestjs/common'
import { resources } from './resources'

@Controller()
export class HomeController {
	@Get()
	@Render('home')
	index() {
		return { resources }
	}
}
