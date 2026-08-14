package bit.project.server;

import bit.project.server.util.seed.Seeder;
import bit.project.server.util.trigger.TriggerInjector;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ApplicationContext;

@SpringBootApplication
public class Application {


	public static void main(String[] args) throws Exception {

		ApplicationContext context = SpringApplication.run(Application.class, args);

		String skipSeed = System.getenv("SKIP_SEED");
		if (skipSeed == null || !skipSeed.equalsIgnoreCase("true")) {
			try {
				Seeder seeder = context.getBean(Seeder.class);
				seeder.seed();
			} catch (Exception e) {
				System.err.println("Seeder failed: " + e.getMessage());
			}

			try {
				TriggerInjector triggerInjector = context.getBean(TriggerInjector.class);
				triggerInjector.inject();
			} catch (Exception e) {
				System.err.println("Trigger injection failed: " + e.getMessage());
			}
		} else {
			System.out.println("SKIP_SEED=true, skipping Seeder and TriggerInjector");
		}
	}

}
